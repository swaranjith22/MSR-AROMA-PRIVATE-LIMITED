import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { PrismaClient } from '@prisma/client'
import { createRequire } from 'node:module'
import { generateSync } from 'otplib'

process.loadEnvFile('.env')
const require = createRequire(import.meta.url)
const { provisionProductPermissions } = require('../dist/modules/products/product-permissions.js')
const { hashPassword } = require('../dist/core.js')
const dbName = `msr_test_products_${Date.now()}`
const ownerUrl = new URL(process.env.DATABASE_URL)
assert.ok(['127.0.0.1', 'localhost'].includes(ownerUrl.hostname))
ownerUrl.pathname = `/${dbName}`
function run(program, args, env = process.env) {
  const result = spawnSync(program, args, { stdio: 'inherit', env })
  if (result.status !== 0) throw new Error(`${program} failed: ${result.status}`)
}
run('docker', ['compose', 'exec', '-T', 'db', 'createdb', '-U', 'msr', dbName])
run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { ...process.env, DATABASE_URL: ownerUrl.toString() })
run('docker', ['compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'msr', '-d', dbName, '-c', 'GRANT USAGE ON SCHEMA public TO msr_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO msr_app;'])
const db = new PrismaClient({ datasources: { db: { url: ownerUrl.toString() } } })
let server
let serverLog = ''
try {
  await provisionProductPermissions(db)
  await provisionProductPermissions(db)
  await db.company.createMany({ data: [{ id: 'test-a', name: 'Test A' }, { id: 'test-b', name: 'Test B' }] })
  const hash = await hashPassword('Test-password-234!')
  const [user, other] = await Promise.all(['test-a', 'test-b'].map((companyId) => db.user.create({ data: { companyId, email: `${companyId}@example.test`, employeeId: `EMP-${companyId}`, name: companyId, role: 'SALES_EMPLOYEE', passwordHash: hash } })))
  const privileged = await db.user.create({ data: { companyId: 'test-a', email: 'super_admin@msr.test', name: 'Test Super Admin', role: 'SUPER_ADMIN', passwordHash: hash } })
  const permissions = await db.permission.findMany({ where: { resource: { in: ['products', 'skus', 'units', 'pricing', 'tax_configurations'] }, action: { in: ['CREATE', 'UPDATE'] } } })
  await db.userPermissionOverride.createMany({ data: permissions.map((p) => ({ userId: user.id, permissionId: p.id, allowed: true })) })
  await db.permission.createMany({ data: ['VIEW', 'CREATE', 'UPDATE'].map((action) => ({ resource: 'parties', action })), skipDuplicates: true })
  const partyPermissions = await db.permission.findMany({ where: { resource: 'parties', action: { in: ['VIEW', 'CREATE', 'UPDATE'] } } })
  await db.userPermissionOverride.createMany({ data: partyPermissions.flatMap((permission) => [
    { userId: user.id, permissionId: permission.id, allowed: true },
    ...(permission.action === 'VIEW' ? [{ userId: other.id, permissionId: permission.id, allowed: true }] : []),
  ]) })
  const runtime = new URL(ownerUrl.toString()); runtime.username = 'msr_app'; runtime.password = process.env.APP_DB_PASSWORD
  server = spawn(process.execPath, ['dist/main.js'], { env: { ...process.env, NODE_ENV: 'test', ALLOW_LOCAL_DEV_MFA_OPTIONAL: 'true', DATABASE_URL: runtime.toString(), INTEGRATION_TEST_MODE: 'true', PORT: '4102' }, stdio: ['ignore', 'pipe', 'pipe'] })
  server.stdout.on('data', (v) => { serverLog += v }); server.stderr.on('data', (v) => { serverLog += v })
  const base = 'http://127.0.0.1:4102/api/v1'
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`${base}/health`)).ok) break } catch {} await new Promise((r) => setTimeout(r, 125)) }
  async function request(path, status, { token, body, method = 'GET' } = {}) {
    const res = await fetch(base + path, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined })
    const text = await res.text(); assert.equal(res.status, status, `${path} ${text}`); return text ? JSON.parse(text) : null
  }
  const login = async (email) => (await request('/auth/login', 200, { method: 'POST', body: { email, password: 'Test-password-234!' } })).accessToken
  const privilegedLogin = await request('/auth/login', 200, { method: 'POST', body: { email: privileged.email, password: 'Test-password-234!' } })
  assert.equal(privilegedLogin.mfaRequired, true)
  assert.equal(privilegedLogin.accessToken, undefined)
  await request('/auth/development-accounts', 404)
  const firstSetup = await request('/auth/mfa/setup', 200, { method: 'POST', body: { challengeToken: privilegedLogin.challengeToken } })
  const setup = await request('/auth/mfa/setup', 200, { method: 'POST', body: { challengeToken: privilegedLogin.challengeToken } })
  assert.notEqual(setup.secret, firstSetup.secret)
  for (const code of ['abc123', '12345', '1234567']) {
    await request('/auth/mfa/enable', 400, { method: 'POST', body: { challengeToken: privilegedLogin.challengeToken, code } })
  }
  const currentCode = generateSync({ secret: setup.secret })
  const previousCode = generateSync({ secret: setup.secret, epoch: Math.floor(Date.now() / 1000) - 30 })
  const wrongCode = ['000000', '111111', '222222'].find((code) => code !== currentCode && code !== previousCode)
  await request('/auth/mfa/enable', 401, { method: 'POST', body: { challengeToken: privilegedLogin.challengeToken, code: wrongCode } })
  const enabled = await request('/auth/mfa/enable', 200, { method: 'POST', body: { challengeToken: privilegedLogin.challengeToken, code: currentCode } })
  assert.ok(enabled.accessToken)
  await db.mfaConfiguration.update({ where: { userId: privileged.id }, data: { lastVerifiedStep: null } })
  const challenge = await request('/auth/login', 200, { method: 'POST', body: { email: privileged.email, password: 'Test-password-234!' } })
  assert.equal(challenge.mfaRequired, true)
  await request('/auth/mfa/verify', 400, { method: 'POST', body: { challengeToken: challenge.challengeToken, code: 'ABCDEF' } })
  const verified = await request('/auth/mfa/verify', 200, { method: 'POST', body: { challengeToken: challenge.challengeToken, code: generateSync({ secret: setup.secret }) } })
  assert.ok(verified.accessToken)
  await request('/auth/login', 401, { method: 'POST', body: { email: user.email, password: 'incorrect-password' } })
  const token = await login(user.email), otherToken = await login(other.email)
  const profile = await request('/auth/me', 200, { token })
  assert.equal(profile.email, user.email)
  await request('/permissions', 403, { token })
  const browserOrigin = 'http://localhost:3000'
  const preflight = await fetch(`${base}/auth/refresh`, { method: 'OPTIONS', headers: { Origin: browserOrigin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'x-csrf-protection' } })
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('access-control-allow-origin'), browserOrigin)
  assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true')
  const signedIn = await fetch(`${base}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: browserOrigin }, body: JSON.stringify({ email: user.employeeId, password: 'Test-password-234!' }) })
  assert.equal(signedIn.status, 200)
  const signInBody = await signedIn.json()
  assert.ok(signInBody.accessToken)
  await db.user.update({ where: { id: other.id }, data: { employeeId: user.employeeId } })
  await request('/auth/login', 401, { method: 'POST', body: { email: user.employeeId, password: 'Test-password-234!' } })
  const firstCookie = signedIn.headers.getSetCookie()[0]
  assert.match(firstCookie, /HttpOnly/i)
  const refreshed = await fetch(`${base}/auth/refresh`, { method: 'POST', headers: { Origin: browserOrigin, 'X-CSRF-Protection': '1', Cookie: firstCookie.split(';')[0] } })
  assert.equal(refreshed.status, 200)
  const refreshedBody = await refreshed.json()
  const rotatedCookie = refreshed.headers.getSetCookie()[0]
  assert.notEqual(firstCookie.split(';')[0], rotatedCookie.split(';')[0])
  await request('/auth/me', 200, { token: refreshedBody.accessToken })
  const logout = await fetch(`${base}/auth/logout`, { method: 'POST', headers: { Origin: browserOrigin, 'X-CSRF-Protection': '1', Cookie: rotatedCookie.split(';')[0] } })
  assert.equal(logout.status, 204)
  await request('/auth/me', 401, { token: refreshedBody.accessToken })
  await request('/products', 401)
  await request('/products', 403, { token: otherToken, method: 'POST', body: { name: 'Forbidden', kind: 'FINISHED_GOODS' } })
  const party = await request('/parties', 201, { token, method: 'POST', body: {
    businessName: 'Test Aroma Dealer',
    dealerType: 'DISTRIBUTOR',
    mobile: '+91 98765 43210',
    email: 'Dealer@Test.example',
    gstin: '27ABCDE1234F1Z5',
    state: 'Telangana',
    district: 'Hyderabad',
    pincode: '500001',
    assignedTo: user.id,
    openingBalancePaise: 50000,
    openingBalanceDirection: 'DEBIT',
    creditLimitPaise: 100000,
    paymentTermsDays: 30,
  } })
  assert.match(party.dealerCode, /^DLR-[A-F0-9]{12}$/)
  assert.equal(party.openingBalancePaise, '50000')
  assert.equal(party.creditLimitPaise, '100000')
  assert.equal(party.email, 'dealer@test.example')
  const dealerPage = await request('/parties/search?search=Aroma&state=Telangana&active=true&page=1&limit=10', 200, { token })
  assert.equal(dealerPage.total, 1)
  assert.equal(dealerPage.data[0].id, party.id)
  await request('/parties', 403, { token: otherToken, method: 'POST', body: { businessName: 'Forbidden Dealer' } })
  await request(`/parties/${party.id}`, 404, { token: otherToken })
  assert.equal((await request('/parties/search', 200, { token: otherToken })).total, 0)
  await request('/parties', 409, { token, method: 'POST', body: { businessName: 'Duplicate GSTIN', gstin: '27ABCDE1234F1Z5' } })
  await request(`/parties/${party.id}`, 400, { token, method: 'PATCH', body: { version: party.version, parentPartyId: party.id } })
  const updatedParty = await request(`/parties/${party.id}`, 200, { token, method: 'PATCH', body: { version: party.version, businessName: 'Updated Aroma Dealer' } })
  assert.equal(updatedParty.version, party.version + 1)
  await request(`/parties/${party.id}`, 409, { token, method: 'PATCH', body: { version: party.version, businessName: 'Stale dealer update' } })
  const unit = await request('/units', 201, { token, method: 'POST', body: { name: 'Grams', code: 'G' } })
  const product = await request('/products', 201, { token, method: 'POST', body: { name: 'Test turmeric', kind: 'FINISHED_GOODS' } })
  const sku1 = await request(`/products/${product.id}/skus`, 201, { token, method: 'POST', body: { unitId: unit.id, packSize: '100', unitsPerCarton: 10, mrpPaise: 5000, barcode: 'TEST-100' } })
  const kilogram = await request('/units', 201, { token, method: 'POST', body: { name: 'Kilograms', code: 'KG' } })
  await request('/unit-conversions', 201, { token, method: 'POST', body: { fromUnitId: kilogram.id, toUnitId: unit.id, multiplier: '1000' } })
  await request('/tax-configurations', 201, { token, method: 'POST', body: { productId: product.id, hsnCode: 'TEST', classification: 'Unverified sample', gstRate: '5', cgstRate: '2.5', sgstRate: '2.5', igstRate: '5', cessRate: '0', effectiveFrom: '2026-01-01' } })
  assert.equal((await request('/tax-configurations', 200, { token }))[0].verifiedAt, null)
  await request(`/products/${product.id}/skus`, 201, { token, method: 'POST', body: { unitId: unit.id, packSize: '200', unitsPerCarton: 10, mrpPaise: 9000 } })
  await request(`/products/${product.id}/skus`, 409, { token, method: 'POST', body: { unitId: unit.id, packSize: '250', unitsPerCarton: 10, mrpPaise: 9000, barcode: 'TEST-100' } })
  await request('/price-lists/items', 201, { token, method: 'POST', body: { skuId: sku1.id, channel: 'DIRECT_CUSTOMER', minimumQuantity: '1', pricePaise: 4200, effectiveFrom: '2026-01-01', taxInclusive: false, reason: 'Synthetic test' } })
  const price = await request(`/pricing/resolve?skuId=${sku1.id}&channel=DIRECT_CUSTOMER&quantity=1&date=2026-12-24`, 200, { token })
  assert.equal(price.pricePaise, '4200')
  const secondProduct = await request('/products', 201, { token, method: 'POST', body: { name: 'Test cumin', kind: 'FINISHED_GOODS' } })
  await request(`/products/${secondProduct.id}/status`, 200, { token, method: 'PATCH', body: { version: secondProduct.version, active: false } })
  const firstPage = await request('/products?page=1&limit=1', 200, { token })
  const secondPage = await request('/products?page=2&limit=1', 200, { token })
  assert.equal(firstPage.data.length, 1)
  assert.equal(firstPage.total, 2)
  assert.equal(secondPage.data.length, 1)
  const searchPage = await request('/products?search=turmeric&kind=FINISHED_GOODS&active=true', 200, { token })
  assert.equal(searchPage.total, 1)
  assert.equal((await request('/products?active=false', 200, { token })).total, 1)
  await request('/products?active=yes', 400, { token })
  await request('/products?kind=INVALID', 400, { token })
  assert.equal((await request('/products', 200, { token })).data.length, 2)
  assert.equal((await request('/products', 200, { token: otherToken })).data.length, 0)
  await request(`/products/${product.id}`, 404, { token: otherToken })
  const rows = await request(`/products/${product.id}/skus`, 200, { token })
  assert.equal(rows.length, 2); assert.equal('manufacturingCostPaise' in rows[0], false)
  assert.equal(rows[0].product.name, 'Test turmeric')
  await request(`/products/${product.id}`, 200, { token, method: 'PATCH', body: { version: product.version, name: 'Updated turmeric' } })
  await request(`/products/${product.id}`, 409, { token, method: 'PATCH', body: { version: product.version, name: 'Stale update' } })
  const history = await request(`/products/${product.id}/history`, 200, { token })
  assert.ok(history.some((entry) => entry.action === 'PRODUCT_CREATED'))
  assert.ok(history.some((entry) => entry.action === 'PRODUCT_UPDATED'))
  console.log(`Product API integration passed using ${dbName}; database retained.`)
} catch (error) { console.error(serverLog); throw error }
finally { if (server) server.kill(); await db.$disconnect() }

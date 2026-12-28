import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { PrismaClient, PermissionAction } from '@prisma/client'
import { generateSync } from 'otplib'

process.loadEnvFile('.env')

const TEST_DATABASE = 'msr_test_auth'
const TEST_PORT = 4101
const base = `http://127.0.0.1:${TEST_PORT}/api/v1`
const origin = 'http://127.0.0.1:3000'
const password = 'Phase2-Test-Password!2026'
const nextPassword = 'Phase2-Changed-Password!2026'
const resetPassword = 'Phase2-Reset-Password!2026'
const roles = [
  'SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE',
  'ACCOUNTANT', 'PURCHASE_MANAGER', 'STOCK_MANAGER', 'PRODUCTION_MANAGER', 'CA',
  'SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER',
]

const sourceUrl = new URL(process.env.DATABASE_URL ?? '')
assert.ok(['127.0.0.1', 'localhost', '::1'].includes(sourceUrl.hostname), 'Integration tests require the local database service.')
sourceUrl.pathname = `/${TEST_DATABASE}`
const databaseUrl = sourceUrl.toString()

function dockerPsql(database, sql) {
  execFileSync('docker', ['compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'msr', '-d', database, '-c', sql], {
    stdio: 'inherit',
  })
}

function recreateDatabase() {
  dockerPsql('postgres', `SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = '${TEST_DATABASE}' AND pid <> pg_backend_pid();`)
  dockerPsql('postgres', `DROP DATABASE IF EXISTS "${TEST_DATABASE}";`)
  dockerPsql('postgres', `CREATE DATABASE "${TEST_DATABASE}";`)
  execFileSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
  })
}

class BrowserClient {
  constructor() { this.accessToken = undefined; this.cookie = undefined }

  async request(path, options = {}) {
    const { method = 'GET', body, auth = true, token = this.accessToken, browser = false, cookie = this.cookie, requestOrigin = origin } = options
    const headers = { Accept: 'application/json', Origin: requestOrigin }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (auth && token) headers.Authorization = `Bearer ${token}`
    if (browser) {
      headers['X-CSRF-Protection'] = '1'
      if (cookie) headers.Cookie = cookie
    }
    const response = await fetch(`${base}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
    const text = await response.text()
    let data = null
    if (text) { try { data = JSON.parse(text) } catch { data = text } }
    const setCookie = response.headers.getSetCookie?.()[0] ?? response.headers.get('set-cookie')
    const match = setCookie && /^msr_refresh=([^;]+)/.exec(setCookie)
    if (match) this.cookie = `msr_refresh=${match[1]}`
    return { status: response.status, data, headers: response.headers, setCookie }
  }

  async expect(path, status, options) {
    const result = await this.request(path, options)
    assert.equal(result.status, status, `${path} expected ${status}, got ${result.status}: ${JSON.stringify(result.data)}`)
    return result
  }

  async login(email, value = password) {
    const result = await this.expect('/auth/login', 200, { method: 'POST', auth: false, body: { email, password: value, rememberMe: false } })
    if (result.data.accessToken) this.accessToken = result.data.accessToken
    return result
  }

  async refresh(cookie = this.cookie) {
    const result = await this.expect('/auth/refresh', 200, { method: 'POST', auth: false, browser: true, cookie })
    this.accessToken = result.data.accessToken
    return result
  }
}

async function waitForServer(processHandle) {
  let output = ''
  processHandle.stdout.on('data', (chunk) => { output += chunk })
  processHandle.stderr.on('data', (chunk) => { output += chunk })
  for (let attempt = 0; attempt < 80; attempt++) {
    try {
      const response = await fetch(`${base}/health`)
      if (response.ok) return
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 125))
  }
  throw new Error(`Integration API did not start. ${output}`)
}

async function seed(db) {
  const { hashPassword } = await import('../dist/core.js')
  const passwordHash = await hashPassword(password)
  await db.company.createMany({ data: [
    { id: 'alpha', name: 'Alpha Company' },
    { id: 'beta', name: 'Beta Company' },
  ] })
  const users = {}
  for (const role of roles) {
    users[role] = await db.user.create({
      data: { companyId: 'alpha', email: `${role.toLowerCase()}@alpha.test`, name: `${role} User`, role, passwordHash, employeeId: `ALPHA-${role}` },
    })
  }
  users.SUPER_ADMIN_2 = await db.user.create({
    data: { companyId: 'alpha', email: 'super-admin-2@alpha.test', name: 'Second Super Admin', role: 'SUPER_ADMIN', passwordHash, employeeId: 'ALPHA-SUPER-2' },
  })
  users.BETA = await db.user.create({
    data: { companyId: 'beta', email: 'retailer@beta.test', name: 'Beta Retailer', role: 'RETAILER', passwordHash, employeeId: 'BETA-RETAILER' },
  })
  const actions = Object.values(PermissionAction)
  const permissions = await Promise.all(['users', 'roles', 'permissions', 'audit_logs', 'parties'].flatMap((resource) => actions.map((action) =>
    db.permission.create({ data: { resource, action } }),
  )))
  const permissionId = new Map(permissions.map((item) => [`${item.resource}:${item.action}`, item.id]))
  const mappings = permissions.map((item) => ({ role: 'SUPER_ADMIN', permissionId: item.id }))
  for (const name of ['users:VIEW', 'parties:VIEW']) mappings.push({ role: 'SALES_EMPLOYEE', permissionId: permissionId.get(name) })
  for (const name of ['parties:VIEW']) mappings.push({ role: 'RETAILER', permissionId: permissionId.get(name) })
  await db.rolePermission.createMany({ data: mappings })
  const ownParty = await db.party.create({ data: { id: 'party-own', companyId: 'alpha', dealerCode: 'ALPHA-OWN', businessName: 'Assigned customer', assignedTo: users.SALES_EMPLOYEE.id } })
  await db.party.create({ data: { id: 'party-other', companyId: 'alpha', dealerCode: 'ALPHA-OTHER', businessName: 'Other customer', assignedTo: users.SALES_MANAGER.id } })
  await db.party.create({ data: { id: 'party-beta', companyId: 'beta', dealerCode: 'BETA-ONLY', businessName: 'Beta customer', assignedTo: users.BETA.id } })
  await db.userCustomerAssignment.create({ data: { companyId: 'alpha', userId: users.SALES_EMPLOYEE.id, partyId: ownParty.id } })
  return users
}

let db
let api
let serverOutput = ''
try {
  recreateDatabase()
  db = new PrismaClient({ datasources: { db: { url: databaseUrl } } })
  const users = await seed(db)
  api = spawn(process.execPath, ['dist/main.js'], {
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      NODE_ENV: 'development',
      EXPOSE_LOCAL_DEVELOPMENT_RESET_TOKENS: 'true',
      INTEGRATION_TEST_MODE: 'true',
      PORT: String(TEST_PORT),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  api.stdout.on('data', (chunk) => { serverOutput += chunk })
  api.stderr.on('data', (chunk) => { serverOutput += chunk })
  await waitForServer(api)

  const cors = await fetch(`${base}/auth/refresh`, { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'x-csrf-protection' } })
  assert.equal(cors.status, 204)
  assert.equal(cors.headers.get('access-control-allow-origin'), origin)
  assert.equal(cors.headers.get('access-control-allow-credentials'), 'true')
  const anonymous = new BrowserClient()
  await anonymous.expect('/auth/refresh', 401, { method: 'POST', auth: false, browser: false })

  // All roles authenticate; privileged roles stop at mandatory MFA rather than receiving a session.
  for (const role of roles) {
    const client = new BrowserClient()
    const result = await client.login(`${role.toLowerCase()}@alpha.test`)
    if (['SUPER_ADMIN', 'ADMIN', 'CA'].includes(role)) {
      assert.equal(result.data.mfaRequired, true, `${role} must require MFA`)
      assert.equal(result.data.setupRequired, true)
      assert.equal(result.data.accessToken, undefined)
      assert.equal(client.cookie, undefined)
    } else {
      assert.ok(result.data.accessToken, `${role} should receive an access token`)
      assert.match(result.setCookie, /HttpOnly/i)
      await client.expect('/auth/logout', 204, { method: 'POST', auth: false, browser: true })
    }
  }
  await db.loginAttempt.deleteMany()

  const superAdmin = new BrowserClient()
  const superLogin = await superAdmin.login('super_admin@alpha.test')
  const setup = await superAdmin.expect('/auth/mfa/setup', 200, { method: 'POST', auth: false, body: { challengeToken: superLogin.data.challengeToken } })
  const enabled = await superAdmin.expect('/auth/mfa/enable', 200, { method: 'POST', auth: false, body: { challengeToken: superLogin.data.challengeToken, code: String(generateSync({ secret: setup.data.secret })) } })
  superAdmin.accessToken = enabled.data.accessToken
  assert.ok(superAdmin.cookie)
  await superAdmin.expect('/auth/me', 200)

  // Refresh requires a trusted browser request, rotates, and rejects replay by revoking the session family.
  const retailer = new BrowserClient()
  await retailer.login('retailer@alpha.test')
  const firstRefresh = retailer.cookie
  await retailer.expect('/auth/refresh', 401, { method: 'POST', auth: false, browser: false })
  await retailer.expect('/auth/refresh', 401, { method: 'POST', auth: false, browser: true, requestOrigin: 'http://evil.example' })
  await retailer.refresh()
  const secondRefresh = retailer.cookie
  assert.notEqual(secondRefresh, firstRefresh)
  await retailer.expect('/auth/refresh', 401, { method: 'POST', auth: false, browser: true, cookie: firstRefresh })
  await retailer.expect('/auth/me', 401)

  const logoutUser = new BrowserClient()
  await logoutUser.login('distributor@alpha.test')
  const logoutAccess = logoutUser.accessToken
  await logoutUser.expect('/auth/logout', 204, { method: 'POST', auth: false, browser: true })
  await logoutUser.expect('/auth/me', 401, { token: logoutAccess })

  // Password reset is available only in this explicit local-development test mode; it is one-time and revokes existing sessions.
  const passwordUser = new BrowserClient()
  await passwordUser.login('retailer@alpha.test')
  const resetRequest = await passwordUser.expect('/auth/forgot-password', 200, { method: 'POST', auth: false, body: { email: 'retailer@alpha.test' } })
  assert.ok(resetRequest.data.developmentResetToken)
  await passwordUser.expect('/auth/reset-password', 200, { method: 'POST', auth: false, body: { token: resetRequest.data.developmentResetToken, newPassword: resetPassword } })
  await passwordUser.expect('/auth/reset-password', 400, { method: 'POST', auth: false, body: { token: resetRequest.data.developmentResetToken, newPassword: resetPassword } })
  const resetLogin = new BrowserClient()
  await resetLogin.login('retailer@alpha.test', resetPassword)
  await resetLogin.expect('/auth/change-password', 200, { method: 'POST', body: { currentPassword: resetPassword, newPassword: nextPassword } })
  await resetLogin.expect('/auth/me', 401)
  const changedLogin = new BrowserClient()
  await changedLogin.login('retailer@alpha.test', nextPassword)

  // Role policy, tenant filtering, and customer assignment filtering are enforced by the API.
  const sales = new BrowserClient()
  await sales.login('sales_employee@alpha.test')
  const salesParties = await sales.expect('/parties', 200)
  assert.deepEqual(salesParties.data.map((party) => party.id), ['party-own'])
  await sales.expect('/parties/party-other', 404)
  await sales.expect('/users', 200)
  await sales.expect('/users', 403, { method: 'POST', body: { email: 'forbidden@alpha.test', name: 'Forbidden', role: 'RETAILER' } })
  await sales.expect('/permissions', 403)
  await superAdmin.expect(`/users/${users.BETA.id}`, 404)
  await superAdmin.expect('/parties/party-beta', 404)

  // Last-super-admin protection, account deactivation, and revocation are tested through the privileged API path.
  // With a sole administrator, the API also refuses self-deactivation; the
  // service-level last-admin count protects role changes/deactivation races.
  await superAdmin.expect(`/users/${users.SUPER_ADMIN.id}/deactivate`, 400, { method: 'PATCH' })
  const created = await superAdmin.expect('/users', 201, { method: 'POST', body: { email: 'deactivate-me@alpha.test', name: 'Deactivate Me', role: 'RETAILER' } })
  const deactivated = new BrowserClient()
  await deactivated.login('deactivate-me@alpha.test', created.data.initialPassword)
  await superAdmin.expect(`/users/${created.data.user.id}/deactivate`, 200, { method: 'PATCH' })
  await deactivated.expect('/auth/me', 401)
  await deactivated.expect('/auth/login', 401, { method: 'POST', auth: false, body: { email: 'deactivate-me@alpha.test', password: created.data.initialPassword } })

  const audits = await superAdmin.expect('/audit-logs?limit=100', 200)
  const actions = new Set(audits.data.data.map((entry) => entry.action))
  for (const action of ['MFA_ENABLED', 'SESSION_REFRESHED', 'PASSWORD_RESET', 'PASSWORD_CHANGED', 'USER_DEACTIVATED']) {
    assert.ok(actions.has(action), `Missing audit event ${action}`)
  }
  console.log('Integration authentication and authorization checks passed')
} finally {
  if (api && !api.killed) api.kill('SIGTERM')
  if (db) await db.$disconnect()
  if (serverOutput.includes('Unhandled request error')) console.error(serverOutput)
  // The test database is deliberately retained for failure inspection. The next run recreates only this database.
}

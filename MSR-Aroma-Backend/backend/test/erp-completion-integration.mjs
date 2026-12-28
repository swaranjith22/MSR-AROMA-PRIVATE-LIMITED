import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { PrismaClient } from '@prisma/client'
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'

process.loadEnvFile('.env')
const require = createRequire(import.meta.url)
const { hashPassword } = require('../dist/core.js')
const { provisionProductPermissions } = require('../dist/modules/products/product-permissions.js')
const { provisionCommercePermissions } = require('../dist/modules/commerce/commerce-permissions.js')
const { provisionErpCompletionPermissions } = require('../dist/modules/permissions/erp-completion-permissions.js')

const dbName = `msr_test_erp_${Date.now()}`
const databaseUrl = new URL(process.env.DATABASE_URL)
assert.ok(['127.0.0.1', 'localhost'].includes(databaseUrl.hostname))
databaseUrl.pathname = `/${dbName}`

function run(program, args, env = process.env) {
  const result = spawnSync(program, args, { stdio: 'inherit', env })
  if (result.status !== 0) throw new Error(`${program} failed: ${result.status}`)
}

run('docker', ['compose', 'exec', '-T', 'db', 'createdb', '-U', 'msr', dbName])
run(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
  ...process.env,
  DATABASE_URL: databaseUrl.toString(),
})
run('docker', [
  'compose', 'exec', '-T', 'db', 'psql', '-v', 'ON_ERROR_STOP=1', '-U', 'msr', '-d', dbName,
  '-c', 'GRANT USAGE ON SCHEMA public TO msr_app; GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO msr_app;',
])

const db = new PrismaClient({ datasources: { db: { url: databaseUrl.toString() } } })
const password = 'Test-password-234!'
let server
let serverLog = ''

try {
  await provisionProductPermissions(db)
  await provisionCommercePermissions(db)
  await provisionErpCompletionPermissions(db)
  await db.permission.createMany({
    data: ['VIEW', 'CREATE', 'UPDATE'].map((action) => ({ resource: 'parties', action })),
    skipDuplicates: true,
  })
  const partyView = await db.permission.findUniqueOrThrow({ where: { resource_action: { resource: 'parties', action: 'VIEW' } } })
  await db.rolePermission.createMany({
    data: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'DISTRIBUTOR'].map((role) => ({
      role,
      permissionId: partyView.id,
    })),
    skipDuplicates: true,
  })
  await db.company.create({ data: { id: 'erp-test', name: 'MSR Completion Test Co.' } })
  const passwordHash = await hashPassword(password)

  const founder = await db.user.create({
    data: {
      companyId: 'erp-test',
      email: 'founder@erp.test',
      employeeId: 'FOUNDER-1',
      name: 'Test Founder',
      role: 'SUPER_ADMIN',
      passwordHash,
    },
  })
  const distributor = await db.user.create({
    data: {
      companyId: 'erp-test',
      email: 'dist@erp.test',
      employeeId: 'DIST-1',
      name: 'Test Distributor User',
      role: 'DISTRIBUTOR',
      passwordHash,
    },
  })
  const caUser = await db.user.create({
    data: {
      companyId: 'erp-test',
      email: 'ca@erp.test',
      employeeId: 'CA-1',
      name: 'Test CA',
      role: 'CA',
      passwordHash,
    },
  })
  const adminGrants = await db.permission.findMany()
  await db.userPermissionOverride.createMany({
    data: adminGrants.map(({ id }) => ({ userId: founder.id, permissionId: id, allowed: true })),
    skipDuplicates: true,
  })

  const runtimeUrl = new URL(databaseUrl)
  runtimeUrl.username = 'msr_app'
  runtimeUrl.password = process.env.APP_DB_PASSWORD
  const base = 'http://127.0.0.1:4105/api/v1'
  async function startServer() {
    server = spawn(process.execPath, ['dist/main.js'], {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: runtimeUrl.toString(),
        INTEGRATION_TEST_MODE: 'true',
        PORT: '4105',
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    server.stdout.on('data', (value) => { serverLog += value })
    server.stderr.on('data', (value) => { serverLog += value })
    for (let attempt = 0; attempt < 100; attempt += 1) {
      try {
        if ((await fetch(`${base}/health`)).ok) return
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    assert.fail(`API did not become healthy.\n${serverLog}`)
  }
  async function stopServer() {
    if (!server) return
    const current = server
    server = undefined
    if (current.exitCode !== null || current.signalCode !== null) return
    const exited = new Promise((resolve) => current.once('exit', resolve))
    current.kill()
    await exited
  }
  await startServer()

  async function request(path, status, { token, body, method = 'GET' } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const text = await response.text()
    assert.equal(response.status, status, `${method} ${path}: ${text}`)
    return text ? JSON.parse(text) : null
  }

  async function login(email, pass = password) {
    const res = await request('/auth/login', 200, {
      method: 'POST',
      body: { email, password: pass },
    })
    assert.ok(res.accessToken, `Expected direct accessToken without MFA for ${email}`)
    return res.accessToken
  }

  const founderToken = await login(founder.email)
  const distToken = await login(distributor.email)
  const caToken = await login(caUser.email)

  // 1. Employee creation, persistence & assignment restrictions
  const empACreated = await request('/employees', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      email: 'empa@erp.test',
      name: 'Employee Alpha',
      role: 'SALES_EMPLOYEE',
      territory: 'Hyderabad West',
      monthlyTargetPaise: '5000000',
    },
  })
  const empBCreated = await request('/employees', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      email: 'empb@erp.test',
      name: 'Employee Beta',
      role: 'SALES_EMPLOYEE',
      territory: 'Warangal',
      monthlyTargetPaise: '4000000',
    },
  })
  // Change initial temporary passwords so logins unlock full API access
  const empAInit = await login(empACreated.employee.email, empACreated.initialPassword)
  await request('/auth/change-password', 200, {
    token: empAInit,
    method: 'POST',
    body: { currentPassword: empACreated.initialPassword, newPassword: password },
  })
  const empAToken = await login(empACreated.employee.email, password)

  const empBInit = await login(empBCreated.employee.email, empBCreated.initialPassword)
  await request('/auth/change-password', 200, {
    token: empBInit,
    method: 'POST',
    body: { currentPassword: empBCreated.initialPassword, newPassword: password },
  })
  const empBToken = await login(empBCreated.employee.email, password)

  // Verify Employee A cannot access Employee B & Distributor cannot access /employees
  const empAList = await request('/employees', 200, { token: empAToken })
  assert.equal(empAList.data.length, 1)
  assert.equal(empAList.data[0].id, empACreated.employee.id)
  await request(`/employees/${empBCreated.employee.id}`, 404, { token: empAToken })
  await request('/employees', 403, { token: distToken })

  // Create Dealer A (assigned to empA) and Dealer B (assigned to empB)
  const dealerA = await request('/parties', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      businessName: 'Alpha Spice Mart',
      dealerType: 'DISTRIBUTOR',
      pricingCategory: 'DISTRIBUTOR',
      assignedTo: empACreated.employee.id,
      state: 'Telangana',
      district: 'Hyderabad',
      openingBalancePaise: 50000,
      openingBalanceDirection: 'DEBIT',
      creditLimitPaise: 5000000,
      paymentTermsDays: 15,
    },
  })
  const dealerB = await request('/parties', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      businessName: 'Beta Spice Agencies',
      dealerType: 'RETAILER',
      assignedTo: empBCreated.employee.id,
      state: 'Telangana',
      district: 'Warangal',
      openingBalancePaise: 0,
      creditLimitPaise: 2000000,
      paymentTermsDays: 10,
    },
  })

  // Dealer assignment scoping & dynamic target update
  assert.ok((await request('/parties', 200, { token: empAToken })).some((d) => d.id === dealerA.id))
  await request(`/parties/${dealerB.id}`, 404, { token: empAToken })
  await request(`/employees/${empACreated.employee.id}/target`, 200, {
    token: founderToken,
    method: 'PATCH',
    body: { monthlyTargetPaise: '7500000' },
  })
  const empADetail = await request(`/employees/${empACreated.employee.id}`, 200, { token: founderToken })
  assert.equal(empADetail.metrics.monthlyTargetPaise, '7500000')

  // 2. Product master, tax configuration, price change & price history
  const whA = await request('/warehouses', 201, {
    token: founderToken,
    method: 'POST',
    body: { code: 'HYD-A', name: 'Hyderabad Main', city: 'Hyderabad', state: 'Telangana' },
  })
  const whB = await request('/warehouses', 201, {
    token: founderToken,
    method: 'POST',
    body: { code: 'WGL-B', name: 'Warangal Depot', city: 'Warangal', state: 'Telangana' },
  })
  await request('/company-settings', 200, {
    token: founderToken,
    method: 'PATCH',
    body: { defaultGstRateBasisPoints: 500, maxDiscountBasisPoints: 200, defaultWarehouseId: whA.id },
  })

  const unit = await request('/units', 201, { token: founderToken, method: 'POST', body: { name: 'Grams', code: 'G' } })
  const prod1 = await request('/products', 201, { token: founderToken, method: 'POST', body: { name: 'MSR Chilli Powder', kind: 'FINISHED_GOODS' } })
  const prod2 = await request('/products', 201, { token: founderToken, method: 'POST', body: { name: 'MSR Haldi Powder', kind: 'FINISHED_GOODS' } })
  const sku1 = await request(`/products/${prod1.id}/skus`, 201, {
    token: founderToken,
    method: 'POST',
    body: { unitId: unit.id, packSize: '100', unitsPerCarton: 10, mrpPaise: 6000 },
  })
  const sku2 = await request(`/products/${prod2.id}/skus`, 201, {
    token: founderToken,
    method: 'POST',
    body: { unitId: unit.id, packSize: '100', unitsPerCarton: 10, mrpPaise: 5000 },
  })

  // Tax creation by founder, second-user verification by CA
  const tax1 = await request('/tax-configurations', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      productId: prod1.id,
      hsnCode: '09042211',
      classification: 'Spices 5% GST',
      gstRate: '5',
      cgstRate: '2.5',
      sgstRate: '2.5',
      igstRate: '5',
      cessRate: '0',
      effectiveFrom: '2026-01-01',
    },
  })
  await request(`/tax-configurations/${tax1.id}/verify`, 200, { token: caToken, method: 'PATCH' })

  // Price creation & update -> Price History tracks previousPaise -> newPaise
  await request('/price-lists/items', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, channel: 'DISTRIBUTOR', minimumQuantity: '1', pricePaise: 5000, effectiveFrom: '2026-01-01', taxInclusive: false, reason: 'Initial launch rate' },
  })
  await request('/price-lists/items', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, channel: 'DISTRIBUTOR', minimumQuantity: '1', pricePaise: 5400, effectiveFrom: '2026-02-01', taxInclusive: false, reason: 'Spice cost revision' },
  })
  await request('/price-lists/items', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku2.id, channel: 'DISTRIBUTOR', minimumQuantity: '1', pricePaise: 4000, effectiveFrom: '2026-01-01', taxInclusive: false, reason: 'Initial haldi rate' },
  })
  const priceHist = await request(`/price-lists/history?skuId=${sku1.id}`, 200, { token: founderToken })
  assert.equal(priceHist[0].newPaise, '5400')
  assert.equal(priceHist[0].previousPaise, '5000')
  assert.equal(priceHist[0].reason, 'Spice cost revision')

  // 3. Inventory inward, adjustments, buckets, warehouse transfers & alerts
  const inwardKey = randomUUID()
  const inwardRes = await request('/stock/inward', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      skuId: sku1.id,
      warehouseId: whA.id,
      quantity: '100',
      batchNo: 'B-CH-01',
      manufacturingDate: '2026-12-01',
      expiryDate: '2027-01-10',
      reorderLevel: '80',
      idempotencyKey: inwardKey,
    },
  })
  assert.equal(inwardRes.quantity, '100')
  assert.equal((await request('/stock/inward', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, warehouseId: whA.id, quantity: '100', batchNo: 'B-CH-01', idempotencyKey: inwardKey },
  })).duplicate, true)

  await request('/stock/inward', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku2.id, warehouseId: whA.id, quantity: '100', batchNo: 'B-HL-01', idempotencyKey: randomUUID() },
  })

  await request('/stock/adjust', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, warehouseId: whA.id, batchNo: 'B-CH-01', deltaType: 'INCREASE', quantity: '20', reason: 'Audit surplus', idempotencyKey: randomUUID() },
  })
  const adjDec = await request('/stock/adjust', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, warehouseId: whA.id, batchNo: 'B-CH-01', deltaType: 'DECREASE', quantity: '10', reason: 'Sample testing', idempotencyKey: randomUUID() },
  })
  assert.equal(adjDec.quantity, '110')
  await request('/stock/adjust', 409, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, warehouseId: whA.id, batchNo: 'B-CH-01', deltaType: 'DECREASE', quantity: '200', reason: 'Over-adjustment', idempotencyKey: randomUUID() },
  })

  // Quarantine -> Release -> Damaged
  await request('/stock/status', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, warehouseId: whA.id, batchNo: 'B-CH-01', sourceBucket: 'AVAILABLE', targetBucket: 'QUARANTINED', quantity: '5', reason: 'QC inspection', idempotencyKey: randomUUID() },
  })
  await request('/stock/status', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, warehouseId: whA.id, batchNo: 'B-CH-01', sourceBucket: 'AVAILABLE', targetBucket: 'DAMAGED', quantity: '3', reason: 'Torn pouches', idempotencyKey: randomUUID() },
  })

  // Warehouse transfer (102 available left in WH-A; transfer 30 to WH-B -> 72 in A, 30 in B)
  const transferKey = randomUUID()
  await request('/stock/transfer', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, fromWarehouseId: whA.id, toWarehouseId: whB.id, batchNo: 'B-CH-01', quantity: '30', note: 'Warangal supply', idempotencyKey: transferKey },
  })
  assert.equal((await request('/stock/transfer', 201, {
    token: founderToken,
    method: 'POST',
    body: { skuId: sku1.id, fromWarehouseId: whA.id, toWarehouseId: whB.id, batchNo: 'B-CH-01', quantity: '30', idempotencyKey: transferKey },
  })).duplicate, true)

  const stockRows = await request('/stock', 200, { token: founderToken })
  const whABal = stockRows.find((r) => r.warehouseId === whA.id && r.skuId === sku1.id)
  const whBBal = stockRows.find((r) => r.warehouseId === whB.id && r.skuId === sku1.id)
  assert.equal(whABal.quantity, '72')
  assert.equal(whABal.quarantinedQuantity, '5')
  assert.equal(whABal.damagedQuantity, '3')
  assert.equal(whBBal.quantity, '30')

  const alerts = await request('/stock/alerts', 200, { token: founderToken })
  assert.ok(alerts.lowStock.some((a) => a.skuId === sku1.id))
  assert.ok(alerts.nearExpiry.some((a) => a.skuId === sku1.id))

  // Edit warehouse details
  const whBUpdated = await request(`/warehouses/${whB.id}`, 200, {
    token: founderToken,
    method: 'PATCH',
    body: { version: whB.version, name: 'Warangal Regional Depot' },
  })
  assert.equal(whBUpdated.name, 'Warangal Regional Depot')

  // 4. Sales orders & partial/complete conversion + duplicate prevention
  const order = await request('/sales-orders', 201, {
    token: empAToken,
    method: 'POST',
    body: {
      dealerId: dealerA.id,
      warehouseId: whA.id,
      idempotencyKey: randomUUID(),
      items: [
        { skuId: sku1.id, quantity: '20', discountBasisPoints: 0 },
        { skuId: sku2.id, quantity: '10', discountBasisPoints: 0 },
      ],
    },
  })
  await request(`/sales-orders/${order.id}/approve`, 201, { token: founderToken, method: 'POST' })

  const convKey1 = randomUUID()
  const convInv1 = await request(`/sales-orders/${order.id}/convert`, 201, {
    token: empAToken,
    method: 'POST',
    body: {
      idempotencyKey: convKey1,
      items: [
        { orderItemId: order.items[0].id, quantity: '10' },
        { orderItemId: order.items[1].id, quantity: '6' },
      ],
    },
  })
  assert.equal((await request(`/sales-orders/${order.id}/convert`, 201, {
    token: empAToken,
    method: 'POST',
    body: {
      idempotencyKey: convKey1,
      items: [{ orderItemId: order.items[0].id, quantity: '10' }],
    },
  })).id, convInv1.id)
  assert.equal((await request(`/sales-orders/${order.id}`, 200, { token: empAToken })).status, 'PARTIALLY_FULFILLED')

  // Over-conversion blocked
  await request(`/sales-orders/${order.id}/convert`, 409, {
    token: empAToken,
    method: 'POST',
    body: {
      idempotencyKey: randomUUID(),
      items: [{ orderItemId: order.items[0].id, quantity: '15' }],
    },
  })

  // Complete remaining conversion
  await request(`/sales-orders/${order.id}/convert`, 201, {
    token: empAToken,
    method: 'POST',
    body: { idempotencyKey: randomUUID() },
  })
  assert.equal((await request(`/sales-orders/${order.id}`, 200, { token: empAToken })).status, 'FULFILLED')
  await request(`/sales-orders/${order.id}/convert`, 409, {
    token: empAToken,
    method: 'POST',
    body: { idempotencyKey: randomUUID() },
  })

  // 5. Financial workflows: Invoice rejection, reversal, payment reversal, cheque bounce, multi-line returns + rejection + credit note
  const rejInv = await request('/invoices', 201, {
    token: empAToken,
    method: 'POST',
    body: { dealerId: dealerA.id, idempotencyKey: randomUUID(), items: [{ skuId: sku1.id, quantity: '2', discountBasisPoints: 0 }] },
  })
  await request(`/invoices/${rejInv.id}/reject`, 201, {
    token: founderToken,
    method: 'POST',
    body: { reason: 'Wrong batch request' },
  })
  assert.equal((await request(`/invoices/${rejInv.id}`, 200, { token: founderToken })).status, 'REJECTED')

  // Approve convInv1 (10 x sku1 @5400 = 54000 + 6 x sku2 @4000 = 24000 => taxable 78000, 5% GST = 3900 => 81900)
  await request(`/invoices/${convInv1.id}/approve`, 201, { token: founderToken, method: 'POST' })
  // Opening balance 50000 + 81900 = 131900
  let balA = (await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id)
  assert.equal(balA.outstandingPaise, '131900')

  // Payment approve + reverse
  const upiPay = await request('/payments', 201, {
    token: empAToken,
    method: 'POST',
    body: { dealerId: dealerA.id, method: 'UPI', amountPaise: '31900', collectedAt: new Date().toISOString(), idempotencyKey: randomUUID() },
  })
  await request(`/payments/${upiPay.id}/approve`, 201, { token: founderToken, method: 'POST' })
  balA = (await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id)
  assert.equal(balA.outstandingPaise, '100000')
  await request(`/payments/${upiPay.id}/reverse`, 201, {
    token: founderToken,
    method: 'POST',
    body: { reason: 'Bank reversal notification' },
  })
  balA = (await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id)
  assert.equal(balA.outstandingPaise, '131900')

  // Cheque clear then bounce
  const chqPay = await request('/payments', 201, {
    token: empAToken,
    method: 'POST',
    body: { dealerId: dealerA.id, method: 'CHEQUE', amountPaise: '20000', collectedAt: new Date().toISOString(), idempotencyKey: randomUUID() },
  })
  await request(`/payments/${chqPay.id}/approve`, 201, { token: founderToken, method: 'POST' })
  await request(`/payments/${chqPay.id}/clear`, 201, { token: founderToken, method: 'POST' })
  assert.equal((await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id).outstandingPaise, '111900')
  await request(`/payments/${chqPay.id}/bounce`, 201, {
    token: founderToken,
    method: 'POST',
    body: { reason: 'Insufficient funds CTS return' },
  })
  assert.equal((await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id).outstandingPaise, '131900')

  // Multi-line sales return: submit -> reject -> resubmit -> approve -> CreditNote without double counting!
  const rejRet = await request('/returns', 201, {
    token: empAToken,
    method: 'POST',
    body: {
      invoiceId: convInv1.id,
      reason: 'Customer return request 1',
      items: [
        { skuId: sku1.id, quantity: '2', restock: true },
        { skuId: sku2.id, quantity: '1', restock: true },
      ],
      idempotencyKey: randomUUID(),
    },
  })
  await request(`/returns/${rejRet.id}/reject`, 201, {
    token: founderToken,
    method: 'POST',
    body: { reason: 'Missing physical inspection slip' },
  })
  // Rejected return leaves full quota available
  const okRet = await request('/returns', 201, {
    token: empAToken,
    method: 'POST',
    body: {
      invoiceId: convInv1.id,
      reason: 'Damaged cartons returned',
      items: [
        { skuId: sku1.id, quantity: '2', restock: true }, // 2 * 5400 * 1.05 = 11340
        { skuId: sku2.id, quantity: '1', restock: false }, // 1 * 4000 * 1.05 = 4200
      ],
      idempotencyKey: randomUUID(),
    },
  })
  assert.equal(okRet.totalPaise, '15540')
  await request(`/returns/${okRet.id}/approve`, 201, { token: founderToken, method: 'POST' })
  // 131900 - 15540 = 116360 (CreditNote created, single ledger entry!)
  assert.equal((await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id).outstandingPaise, '116360')
  const cnPage = await request('/credit-notes', 200, { token: empAToken })
  assert.equal(cnPage.data.length, 1)
  assert.equal(cnPage.data[0].amountPaise, '15540')

  // Invoice reversal on separate standalone approved invoice
  const standInv = await request('/invoices', 201, {
    token: empAToken,
    method: 'POST',
    body: { dealerId: dealerA.id, idempotencyKey: randomUUID(), items: [{ skuId: sku2.id, quantity: '5', discountBasisPoints: 0 }] },
  })
  await request(`/invoices/${standInv.id}/approve`, 201, { token: founderToken, method: 'POST' })
  // 5 * 4000 * 1.05 = 21000 => outstanding = 116360 + 21000 = 137360
  assert.equal((await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id).outstandingPaise, '137360')
  await request(`/invoices/${standInv.id}/reverse`, 201, {
    token: founderToken,
    method: 'POST',
    body: { reason: 'Duplicate billing void' },
  })
  assert.equal((await request('/outstanding', 200, { token: empAToken })).find((d) => d.id === dealerA.id).outstandingPaise, '116360')

  // 6. Dashboard reconciliation & scoping + persistence across server restart
  const dashFounder = await request('/dashboard/summary?datePreset=all_time', 200, { token: founderToken })
  assert.equal(dashFounder.kpis.totalBilledPaise, '81900')
  assert.equal(dashFounder.kpis.salesReturnsPaise, '15540')
  assert.equal(dashFounder.kpis.outstandingBalancePaise, '116360')

  const dashEmpB = await request('/dashboard/summary?datePreset=all_time', 200, { token: empBToken })
  assert.equal(dashEmpB.kpis.totalBilledPaise, '0')
  assert.equal(dashEmpB.kpis.outstandingBalancePaise, '0')

  await stopServer()
  await startServer()
  const persistedEmp = await request(`/employees/${empACreated.employee.id}`, 200, { token: founderToken })
  assert.equal(persistedEmp.metrics.monthlyTargetPaise, '7500000')
  assert.equal((await request('/parties', 200, { token: founderToken })).length, 2)

  // 7. Reports (all 14 DB-backed reports + scoping), Communications (WhatsApp), Settings & Approval Policies
  const reportTypes = [
    'sales',
    'payments',
    'outstanding',
    'aging',
    'ledger',
    'product-sales',
    'sku-sales',
    'dealer-performance',
    'employee-performance',
    'returns',
    'inventory',
    'stock-movements',
    'discounts',
    'gst-sales',
  ]
  for (const rType of reportTypes) {
    const query = rType === 'ledger' ? `?dealerId=${dealerA.id}` : ''
    const rep = await request(`/reports/${rType}${query}`, 200, { token: founderToken })
    assert.equal(rep.type, rType)
    assert.ok(Array.isArray(rep.data), `Expected data array for ${rType}`)
    assert.ok(rep.totals !== undefined, `Expected totals for ${rType}`)
  }
  // Verify Employee A's sales report only sees their own dealer transactions, whereas Employee B sees 0 sales rows
  const empASalesReport = await request('/reports/sales', 200, { token: empAToken })
  assert.ok(empASalesReport.data.length >= 1)
  const empBSalesReport = await request('/reports/sales', 200, { token: empBToken })
  assert.equal(empBSalesReport.data.length, 0)

  // Company Settings profile & full configuration persistence
  const updatedSettings = await request('/company-settings', 200, {
    token: founderToken,
    method: 'PATCH',
    body: {
      companyName: 'MSR AROMA PRIVATE LIMITED',
      tradeName: 'MSR AROMA SPICES',
      tagline: 'PURITY IS OUR PROMISE',
      gstin: '36AAACM1234F1Z5',
      pan: 'AAACM1234F',
      city: 'Hyderabad',
      state: 'Telangana',
      financialYear: 'FY 2026-27',
      invoicePrefix: 'INV-26-',
      receiptPrefix: 'RCT-26-',
      creditNotePrefix: 'CN-26-',
      bankName: 'HDFC Bank',
      bankIfsc: 'HDFC0000123',
      defaultPaymentTermsDays: 21,
      documentFooter: 'Subject to Hyderabad jurisdiction.',
    },
  })
  assert.equal(updatedSettings.gstin, '36AAACM1234F1Z5')
  assert.equal(updatedSettings.invoicePrefix, 'INV-26-')
  const profileView = await request('/company-settings/profile', 200, { token: empAToken })
  assert.equal(profileView.invoicePrefix, 'INV-26-')
  assert.equal(profileView.bankIfsc, 'HDFC0000123')

  // Approval policies GET & PATCH (founder succeeds, employee blocked)
  const policies = await request('/approval-policies', 200, { token: founderToken })
  assert.ok(Array.isArray(policies) && policies.length >= 6)
  const existingBill = policies.find((p) => p.category === 'BILL_APPROVAL')
  const billPolicy = await request('/approval-policies/BILL_APPROVAL', 200, {
    token: founderToken,
    method: 'PATCH',
    body: { version: existingBill?.version ?? 1, thresholdPaise: '50000', multiStage: true },
  })
  assert.equal(billPolicy.thresholdPaise, '50000')
  await request('/approval-policies/BILL_APPROVAL', 403, {
    token: empAToken,
    method: 'PATCH',
    body: { version: billPolicy.version, thresholdPaise: '0' },
  })

  // Communications (WhatsApp templates & dealer communication logs)
  const templates = await request('/communications/templates', 200, { token: empAToken })
  assert.ok(Array.isArray(templates) && templates.length >= 4)
  const createdTpl = await request('/communications/templates', 201, {
    token: founderToken,
    method: 'POST',
    body: {
      name: 'Custom Dispatch Notice',
      category: 'PAYMENT_REMINDER',
      subject: 'Dispatch Update',
      body: 'Dear {{dealerName}}, outstanding is {{outstanding}}.',
    },
  })
  assert.equal(createdTpl.name, 'Custom Dispatch Notice')
  const patchedTpl = await request(`/communications/templates/${createdTpl.id}`, 200, {
    token: founderToken,
    method: 'PATCH',
    body: { name: 'Payment Reminder Custom' },
  })
  assert.equal(patchedTpl.name, 'Payment Reminder Custom')

  // Dealer A belongs to empA -> preparing WhatsApp message persists log & returns wa.me link
  const prepLog = await request('/communications/logs', 201, {
    token: empAToken,
    method: 'POST',
    body: {
      dealerId: dealerA.id,
      templateId: createdTpl.id,
      category: 'PAYMENT_REMINDER',
      recipientPhone: '9876543210',
      message: 'Dear Dealer A, please arrange ₹1,163.60.',
    },
  })
  assert.ok(prepLog.waMeUrl && prepLog.waMeUrl.startsWith('https://wa.me/'))
  const empALogs = await request(`/communications/logs?dealerId=${dealerA.id}`, 200, { token: empAToken })
  assert.equal(empALogs.length, 1)
  // Cross-employee isolation on communications log creation (returns 403)
  await request('/communications/logs', 403, {
    token: empBToken,
    method: 'POST',
    body: {
      dealerId: dealerA.id,
      category: 'PAYMENT_REMINDER',
      recipientPhone: '9876543210',
      message: 'Unauthorized access check',
    },
  })

  console.log(`ERP completion integration suite passed against isolated DB ${dbName}; database retained.`)
} catch (error) {
  console.error(serverLog)
  throw error
} finally {
  if (server) server.kill()
  await db.$disconnect()
}

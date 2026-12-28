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
const dbName = `msr_test_commerce_${Date.now()}`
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
  await db.permission.createMany({
    data: ['VIEW', 'CREATE', 'UPDATE'].map((action) => ({ resource: 'parties', action })),
    skipDuplicates: true,
  })
  await db.company.create({ data: { id: 'commerce-test', name: 'Commerce Acceptance Co.' } })
  const passwordHash = await hashPassword(password)
  const seller = await db.user.create({
    data: {
      companyId: 'commerce-test',
      email: 'seller@commerce.test',
      employeeId: 'SELLER-1',
      name: 'Test Seller',
      role: 'SALES_EMPLOYEE',
      passwordHash,
    },
  })
  const approver = await db.user.create({
    data: {
      companyId: 'commerce-test',
      email: 'approver@commerce.test',
      employeeId: 'APPROVER-1',
      name: 'Test Approver',
      role: 'ACCOUNTANT',
      passwordHash,
    },
  })
  const outsider = await db.user.create({
    data: {
      companyId: 'commerce-test',
      email: 'outsider@commerce.test',
      employeeId: 'OUTSIDER-1',
      name: 'Unassigned Employee',
      role: 'SALES_EMPLOYEE',
      passwordHash,
    },
  })

  const grantNames = [
    'parties:VIEW', 'parties:CREATE',
    'products:VIEW', 'products:CREATE',
    'skus:VIEW', 'skus:CREATE',
    'units:VIEW', 'units:CREATE',
    'pricing:VIEW', 'pricing:CREATE',
    'inventory:VIEW', 'inventory:CREATE',
    'invoices:VIEW', 'invoices:CREATE', 'invoices:APPROVE',
    'payments:VIEW', 'payments:CREATE', 'payments:APPROVE', 'payments:REJECT',
    'returns:VIEW', 'returns:CREATE', 'returns:APPROVE',
    'ledger:VIEW', 'settings:VIEW', 'settings:MANAGE',
  ]
  const grants = await db.permission.findMany({
    where: { OR: grantNames.map((value) => {
      const [resource, action] = value.split(':')
      return { resource, action }
    }) },
  })
  const sellerGrants = grants.filter(({ resource, action }) =>
    !['APPROVE', 'REJECT', 'MANAGE'].includes(action) && resource !== 'settings',
  )
  await db.userPermissionOverride.createMany({
    data: [
      ...sellerGrants.map(({ id }) => ({ userId: seller.id, permissionId: id, allowed: true })),
      ...grants.map(({ id }) => ({ userId: approver.id, permissionId: id, allowed: true })),
      ...sellerGrants.map(({ id }) => ({ userId: outsider.id, permissionId: id, allowed: true })),
    ],
    skipDuplicates: true,
  })

  const runtimeUrl = new URL(databaseUrl)
  runtimeUrl.username = 'msr_app'
  runtimeUrl.password = process.env.APP_DB_PASSWORD
  const base = 'http://127.0.0.1:4104/api/v1'
  async function startServer() {
    server = spawn(process.execPath, ['dist/main.js'], {
      env: {
        ...process.env,
        NODE_ENV: 'test',
        DATABASE_URL: runtimeUrl.toString(),
        INTEGRATION_TEST_MODE: 'true',
        PORT: '4104',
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

  async function login(email) {
    return (await request('/auth/login', 200, {
      method: 'POST',
      body: { email, password },
    })).accessToken
  }

  const sellerToken = await login(seller.email)
  const approverToken = await login(approver.email)
  const outsiderToken = await login(outsider.email)
  const dealer = await request('/parties', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      businessName: 'Acceptance Dealer',
      dealerType: 'DISTRIBUTOR',
      assignedTo: seller.id,
      openingBalancePaise: 0,
      creditLimitPaise: 0,
    },
  })
  await db.userCustomerAssignment.create({
    data: { companyId: 'commerce-test', userId: approver.id, partyId: dealer.id },
  })

  const settings = await request('/company-settings', 200, { token: approverToken })
  assert.equal(settings.defaultGstRateBasisPoints, 0)
  await request('/company-settings', 200, {
    token: approverToken,
    method: 'PATCH',
    body: { defaultGstRateBasisPoints: 500, maxDiscountBasisPoints: 200 },
  })
  const warehouse = await request('/warehouses', 201, {
    token: approverToken,
    method: 'POST',
    body: { code: 'MAIN', name: 'Main Warehouse' },
  })
  await request('/company-settings', 200, {
    token: approverToken,
    method: 'PATCH',
    body: { defaultGstRateBasisPoints: 500, maxDiscountBasisPoints: 200, defaultWarehouseId: warehouse.id },
  })
  const unit = await request('/units', 201, {
    token: sellerToken,
    method: 'POST',
    body: { name: 'Grams', code: 'G' },
  })
  const product = await request('/products', 201, {
    token: sellerToken,
    method: 'POST',
    body: { name: 'Acceptance turmeric', kind: 'FINISHED_GOODS' },
  })
  const sku = await request(`/products/${product.id}/skus`, 201, {
    token: sellerToken,
    method: 'POST',
    body: { unitId: unit.id, packSize: '100', unitsPerCarton: 10, mrpPaise: 5000 },
  })
  await request('/price-lists/items', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      skuId: sku.id,
      channel: 'DIRECT_CUSTOMER',
      minimumQuantity: '1',
      pricePaise: 5000,
      effectiveFrom: '2026-01-01',
      taxInclusive: false,
      reason: 'Acceptance test price',
    },
  })
  const stockKey = randomUUID()
  await request('/stock/opening', 201, {
    token: approverToken,
    method: 'POST',
    body: { skuId: sku.id, warehouseId: warehouse.id, quantity: '100', idempotencyKey: stockKey },
  })
  const duplicateStock = await request('/stock/opening', 201, {
    token: approverToken,
    method: 'POST',
    body: { skuId: sku.id, warehouseId: warehouse.id, quantity: '100', idempotencyKey: stockKey },
  })
  assert.equal(duplicateStock.duplicate, true)

  const invoiceKey = randomUUID()
  const invoiceInput = {
    dealerId: dealer.id,
    idempotencyKey: invoiceKey,
    items: [{ skuId: sku.id, quantity: '20', discountBasisPoints: 300 }],
  }
  const invoice = await request('/invoices', 201, {
    token: sellerToken,
    method: 'POST',
    body: invoiceInput,
  })
  assert.equal((await request('/invoices', 201, { token: sellerToken, method: 'POST', body: invoiceInput })).id, invoice.id)
  assert.equal(invoice.status, 'PENDING_DISCOUNT_APPROVAL')
  assert.equal(invoice.taxablePaise, '97000')
  assert.equal(invoice.discountPaise, '3000')
  assert.equal(invoice.gstPaise, '4850')
  assert.equal(invoice.totalPaise, '101850')
  assert.equal((await request('/stock', 200, { token: approverToken }))[0].quantity, '100')
  await request(`/invoices/${invoice.id}/discount/approve`, 201, {
    token: approverToken,
    method: 'POST',
  })
  await request(`/invoices/${invoice.id}/approve`, 201, {
    token: approverToken,
    method: 'POST',
  })
  await request(`/invoices/${invoice.id}/approve`, 404, {
    token: approverToken,
    method: 'POST',
  })
  assert.equal((await request('/stock', 200, { token: approverToken }))[0].quantity, '80')
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '101850')
  await request(`/parties/${dealer.id}/ledger`, 403, { token: outsiderToken })

  const payment = await request('/payments', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      dealerId: dealer.id,
      method: 'UPI',
      amountPaise: '50000',
      collectedAt: new Date().toISOString(),
      reference: 'acceptance-payment',
      idempotencyKey: randomUUID(),
    },
  })
  assert.equal(payment.status, 'PENDING_APPROVAL')
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '101850')
  await request(`/payments/${payment.id}/approve`, 201, {
    token: approverToken,
    method: 'POST',
  })
  await request(`/payments/${payment.id}/approve`, 404, {
    token: approverToken,
    method: 'POST',
  })
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '51850')
  assert.equal((await db.paymentAllocation.aggregate({ _sum: { amountPaise: true } }))._sum.amountPaise, 50000n)
  assert.equal((await request(`/parties/${dealer.id}/ledger`, 200, { token: sellerToken })).closingBalancePaise, '51850')

  const rejected = await request('/payments', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      dealerId: dealer.id,
      method: 'CASH',
      amountPaise: '2500',
      collectedAt: new Date().toISOString(),
      idempotencyKey: randomUUID(),
    },
  })
  await request(`/payments/${rejected.id}/reject`, 201, {
    token: approverToken,
    method: 'POST',
    body: { reason: 'Synthetic rejection test' },
  })
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '51850')

  const salesReturn = await request('/returns', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      invoiceId: invoice.id,
      reason: 'Acceptance return',
      idempotencyKey: randomUUID(),
      items: [{ skuId: sku.id, quantity: '1', restock: true }],
    },
  })
  const returnPage = await request('/returns?page=1&limit=10', 200, { token: sellerToken })
  assert.equal(returnPage.data[0].id, salesReturn.id)
  assert.equal(returnPage.data[0].invoice.invoiceNumber, invoice.invoiceNumber)
  assert.equal(returnPage.data[0].items[0].sku.code, sku.code)
  await request(`/returns/${salesReturn.id}/approve`, 201, {
    token: approverToken,
    method: 'POST',
  })
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '46757')
  assert.equal((await request('/stock', 200, { token: approverToken }))[0].quantity, '81')
  await request('/returns', 409, {
    token: sellerToken,
    method: 'POST',
    body: {
      invoiceId: invoice.id,
      reason: 'Excess quantity rejection',
      idempotencyKey: randomUUID(),
      items: [{ skuId: sku.id, quantity: '20', restock: true }],
    },
  })

  const insufficientInvoice = await request('/invoices', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      dealerId: dealer.id,
      idempotencyKey: randomUUID(),
      items: [{ skuId: sku.id, quantity: '82', discountBasisPoints: 0 }],
    },
  })
  await request(`/invoices/${insufficientInvoice.id}/approve`, 409, {
    token: approverToken,
    method: 'POST',
  })
  assert.equal((await request('/stock', 200, { token: approverToken }))[0].quantity, '81')
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '46757')

  const cheque = await request('/payments', 201, {
    token: sellerToken,
    method: 'POST',
    body: {
      dealerId: dealer.id,
      method: 'CHEQUE',
      amountPaise: '10000',
      collectedAt: new Date().toISOString(),
      idempotencyKey: randomUUID(),
    },
  })
  await request(`/payments/${cheque.id}/approve`, 201, {
    token: approverToken,
    method: 'POST',
  })
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '46757')
  await request(`/payments/${cheque.id}/clear`, 201, {
    token: approverToken,
    method: 'POST',
  })
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '36757')

  const employeeInvoice = await fetch(`${base}/invoices`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${outsiderToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      dealerId: dealer.id,
      idempotencyKey: randomUUID(),
      items: [{ skuId: sku.id, quantity: '1', discountBasisPoints: 0 }],
    }),
  })
  assert.equal(employeeInvoice.status, 403)
  const idempotentEmployeeInvoice = await fetch(`${base}/invoices`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${outsiderToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(invoiceInput),
  })
  assert.equal(idempotentEmployeeInvoice.status, 403)

  await stopServer()
  await startServer()
  const persistedInvoices = await request('/invoices', 200, { token: sellerToken })
  assert.ok(persistedInvoices.data.some((record) => record.id === invoice.id))
  assert.equal((await request('/outstanding', 200, { token: sellerToken }))[0].outstandingPaise, '36757')
  assert.equal((await request('/stock', 200, { token: approverToken }))[0].quantity, '81')

  const immutableLedger = await db.customerLedgerEntry.findFirstOrThrow({
    where: { companyId: 'commerce-test', dealerId: dealer.id },
  })
  await assert.rejects(db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.company_id', ${'commerce-test'}, true), set_config('app.user_id', ${approver.id}, true)`
    await tx.customerLedgerEntry.update({
      where: { id: immutableLedger.id },
      data: { description: 'tamper' },
    })
  }))
  const stockMovement = await db.stockMovement.findFirstOrThrow({
    where: { companyId: 'commerce-test' },
  })
  await assert.rejects(db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT set_config('app.company_id', ${'commerce-test'}, true), set_config('app.user_id', ${approver.id}, true)`
    await tx.stockMovement.delete({ where: { id: stockMovement.id } })
  }))

  console.log(`Commerce workflow integration passed against isolated database ${dbName}; database retained.`)
} catch (error) {
  console.error(serverLog)
  throw error
} finally {
  if (server) server.kill()
  await db.$disconnect()
}

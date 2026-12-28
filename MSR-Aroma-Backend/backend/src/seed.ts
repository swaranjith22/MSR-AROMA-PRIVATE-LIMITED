import { PrismaClient, PermissionAction, Role } from '@prisma/client'
import { randomBytes } from 'node:crypto'
import { hashPassword, randomToken } from './core'
import { provisionProductPermissions } from './modules/products/product-permissions'
import { provisionCommercePermissions } from './modules/commerce/commerce-permissions'
import { provisionErpCompletionPermissions } from './modules/permissions/erp-completion-permissions'

const db = new PrismaClient()

const accountSeeds: Array<{ role: Role; email: string; name: string; department: string; designation: string }> = [
  { role: 'SUPER_ADMIN', email: 'super_admin@msr.test', name: 'Development Super Admin', department: 'Management', designation: 'Managing Director' },
  { role: 'ADMIN', email: 'admin@msr.test', name: 'Development Admin', department: 'Operations', designation: 'System Administrator' },
  { role: 'GENERAL_MANAGER', email: 'general_manager@msr.test', name: 'Development General Manager', department: 'Management', designation: 'General Manager' },
  { role: 'SALES_MANAGER', email: 'sales_manager@msr.test', name: 'Development Sales Manager', department: 'Sales', designation: 'Sales Manager' },
  { role: 'SALES_EMPLOYEE', email: 'sales1@msr.test', name: 'Demo Sales 1', department: 'Sales', designation: 'Sales Employee' },
  { role: 'ACCOUNTANT', email: 'accountant@msr.test', name: 'Development Accountant', department: 'Finance', designation: 'Accountant' },
  { role: 'PURCHASE_MANAGER', email: 'purchase_manager@msr.test', name: 'Development Purchase Manager', department: 'Purchase', designation: 'Purchase Manager' },
  { role: 'STOCK_MANAGER', email: 'stock_manager@msr.test', name: 'Development Stock Manager', department: 'Warehouse', designation: 'Stock Manager' },
  { role: 'PRODUCTION_MANAGER', email: 'production_manager@msr.test', name: 'Development Production Manager', department: 'Production', designation: 'Production Manager' },
  { role: 'CA', email: 'ca@msr.test', name: 'Development Chartered Accountant', department: 'Finance', designation: 'Chartered Accountant' },
  { role: 'SUPER_STOCKIST', email: 'super_stockist@msr.test', name: 'Development Super Stockist', department: 'Channel', designation: 'Super Stockist' },
  { role: 'DISTRIBUTOR', email: 'distributor@msr.test', name: 'Development Distributor', department: 'Channel', designation: 'Distributor' },
  { role: 'RETAILER', email: 'retailer@msr.test', name: 'Development Retailer', department: 'Channel', designation: 'Retailer' },
]

const actions = Object.values(PermissionAction)
const resources = ['users', 'roles', 'permissions', 'audit_logs', 'parties']
const permitted: Record<Role, string[]> = {
  SUPER_ADMIN: resources.flatMap((resource) => actions.map((action) => `${resource}:${action}`)),
  ADMIN: [
    'users:VIEW', 'users:CREATE', 'users:UPDATE', 'users:MANAGE',
    'roles:VIEW', 'permissions:VIEW', 'audit_logs:VIEW', 'audit_logs:EXPORT',
    'parties:VIEW', 'parties:CREATE', 'parties:UPDATE', 'parties:APPROVE', 'parties:EXPORT',
  ],
  GENERAL_MANAGER: ['users:VIEW', 'roles:VIEW', 'audit_logs:VIEW', 'parties:VIEW'],
  SALES_MANAGER: ['users:VIEW', 'roles:VIEW', 'parties:VIEW'],
  SALES_EMPLOYEE: ['users:VIEW', 'parties:VIEW'],
  ACCOUNTANT: ['users:VIEW', 'roles:VIEW', 'audit_logs:VIEW', 'audit_logs:EXPORT', 'parties:VIEW'],
  PURCHASE_MANAGER: ['users:VIEW', 'roles:VIEW'],
  STOCK_MANAGER: ['users:VIEW', 'roles:VIEW'],
  PRODUCTION_MANAGER: ['users:VIEW', 'roles:VIEW'],
  CA: ['users:VIEW', 'roles:VIEW', 'audit_logs:VIEW', 'audit_logs:EXPORT'],
  SUPER_STOCKIST: ['users:VIEW', 'roles:VIEW', 'parties:VIEW'],
  DISTRIBUTOR: ['users:VIEW', 'roles:VIEW', 'parties:VIEW'],
  RETAILER: ['users:VIEW', 'roles:VIEW', 'parties:VIEW'],
}

async function seed() {
  if (process.env.NODE_ENV !== 'development' ||
      !/^postgresql:\/\/msr:[a-f0-9]{48}@127\.0\.0\.1:55432\/msr_dev$/.test(process.env.DATABASE_URL ?? '')) {
    throw new Error('Development seed is restricted to the local development database.')
  }

  await db.company.upsert({
    where: { id: 'demo' },
    update: {},
    create: { id: 'demo', name: 'MSR AROMA PRIVATE LIMITED' },
  })

  const users = new Map<Role, { id: string; companyId: string; employeeId: string }>()
  const newlyCreated: Array<{ email: string; password: string }> = []
  for (const account of accountSeeds) {
    let user = await db.user.findUnique({ where: { email: account.email } })
    if (!user) {
      const password = randomToken(24)
      user = await db.user.create({
        data: {
          companyId: 'demo',
          email: account.email,
          name: account.name,
          role: account.role,
          passwordHash: await hashPassword(password),
          employeeId: `DEV-${randomBytes(5).toString('hex').toUpperCase()}`,
          department: account.department,
          designation: account.designation,
          mustChangePassword: true,
        },
      })
      newlyCreated.push({ email: account.email, password })
    }
    if (user.companyId !== 'demo') {
      throw new Error(`Development account ${account.email} belongs to a different company.`)
    }
    const employeeCode = user.employeeId ?? `DEV-${randomBytes(5).toString('hex').toUpperCase()}`
    if (!user.employeeId) {
      user = await db.user.update({ where: { id: user.id }, data: { employeeId: employeeCode } })
    }
    await db.employeeProfile.upsert({
      where: { userId: user.id },
      update: {},
      create: {
        employeeCode,
        company: { connect: { id: 'demo' } },
        user: { connect: { companyId_id: { companyId: 'demo', id: user.id } } },
      },
    })
    users.set(account.role, { id: user.id, companyId: user.companyId, employeeId: employeeCode })
  }

  const salesManager = users.get('SALES_MANAGER')
  const generalManager = users.get('GENERAL_MANAGER')
  if (salesManager && generalManager) {
    await db.user.update({
      where: { id: salesManager.id },
      data: { reportingManager: { connect: { id: generalManager.id } } },
    })
  }
  for (const role of ['SALES_EMPLOYEE', 'ACCOUNTANT', 'PURCHASE_MANAGER', 'STOCK_MANAGER', 'PRODUCTION_MANAGER', 'CA'] as Role[]) {
    const user = users.get(role)
    if (user && generalManager) {
      await db.user.update({
        where: { id: user.id },
        data: { reportingManager: { connect: { id: generalManager.id } } },
      })
    }
  }
  const salesEmployee = users.get('SALES_EMPLOYEE')
  if (salesEmployee) {
    const legacySales2 = await db.user.findUnique({ where: { email: 'sales2@msr.test' } })
    if (legacySales2 && legacySales2.companyId === 'demo') {
      const legacyCode = legacySales2.employeeId ?? `DEV-${randomBytes(5).toString('hex').toUpperCase()}`
      if (!legacySales2.employeeId) {
        await db.user.update({ where: { id: legacySales2.id }, data: { employeeId: legacyCode } })
      }
      await db.employeeProfile.upsert({
        where: { userId: legacySales2.id },
        update: {},
        create: {
          employeeCode: legacyCode,
          company: { connect: { id: 'demo' } },
          user: { connect: { companyId_id: { companyId: 'demo', id: legacySales2.id } } },
        },
      })
      await db.userTerritoryAssignment.createMany({
        data: [{ companyId: 'demo', userId: legacySales2.id, territoryId: 'DEV-WARANGAL' }],
        skipDuplicates: true,
      })
    }
    const parties = await db.party.findMany({
      where: { companyId: 'demo', assignedTo: salesEmployee.id },
      select: { id: true },
    })
    if (parties.length) {
      await db.userCustomerAssignment.createMany({
        data: parties.map(({ id }) => ({ companyId: 'demo', userId: salesEmployee.id, partyId: id })),
        skipDuplicates: true,
      })
    }
    await db.userTerritoryAssignment.createMany({
      data: [{ companyId: 'demo', userId: salesEmployee.id, territoryId: 'DEV-HYDERABAD-WEST' }],
      skipDuplicates: true,
    })
  }

  const permissionRows = await Promise.all(resources.flatMap((resource) =>
    actions.map(async (action) => {
      const permission = await db.permission.upsert({
        where: {
          resource_action: {
            resource,
            action,
          },
        },
        update: {},
        create: {
          resource,
          action,
          description: `${action} ${resource.replaceAll('_', ' ')}`,
        },
      })
      return { resource, action, id: permission.id }
    }),
  ))
  const permissionIds = new Map(permissionRows.map((permission) => [
    `${permission.resource}:${permission.action}`,
    permission.id,
  ]))
  const mappings = (Object.keys(permitted) as Role[]).flatMap((role) =>
    permitted[role].flatMap((name) => {
      const permissionId = permissionIds.get(name)
      return permissionId ? [{ role, permissionId }] : []
    }),
  )
  if (mappings.length) await db.rolePermission.createMany({ data: mappings, skipDuplicates: true })
  await provisionProductPermissions(db)
  await provisionCommercePermissions(db)
  await provisionErpCompletionPermissions(db)

  for (const account of newlyCreated) {
    console.log(`New local development login (save now; shown only once): ${account.email} ${account.password}`)
  }
  if (!newlyCreated.length) console.log('All development role accounts already exist; no credentials were regenerated.')
}

seed()
  .catch((error: unknown) => {
    console.error('Development seed failed.', error instanceof Error ? error.message : 'Unknown error.')
    process.exitCode = 1
  })
  .finally(() => db.$disconnect())

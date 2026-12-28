import { PermissionAction, PrismaClient, Role } from '@prisma/client'

const grants: Record<string, Partial<Record<PermissionAction, Role[]>>> = {
  invoices: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'CA'],
    CREATE: ['ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    APPROVE: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
    REJECT: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'SALES_MANAGER'],
    CANCEL: ['ADMIN', 'GENERAL_MANAGER'],
  },
  orders: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'STOCK_MANAGER'],
    CREATE: ['ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    UPDATE: ['ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    APPROVE: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER'],
    CANCEL: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER'],
  },
  credit_notes: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'CA'],
    EXPORT: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'CA'],
  },
  payments: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT'],
    CREATE: ['ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    APPROVE: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
    REJECT: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
    CANCEL: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
  },
  returns: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT'],
    CREATE: ['ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    APPROVE: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
    REJECT: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
  },
  inventory: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'STOCK_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    CREATE: ['ADMIN', 'STOCK_MANAGER'],
    UPDATE: ['ADMIN', 'STOCK_MANAGER'],
    MANAGE: ['ADMIN', 'STOCK_MANAGER'],
  },
  ledger: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    EXPORT: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
    PRINT: ['ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT'],
  },
  settings: {
    VIEW: ['ADMIN', 'GENERAL_MANAGER'],
    MANAGE: ['ADMIN'],
  },
}

export async function provisionCommercePermissions(db: PrismaClient) {
  for (const [resource, actionGrants] of Object.entries(grants)) {
    for (const action of Object.values(PermissionAction)) {
      const permission = await db.permission.upsert({
        where: { resource_action: { resource, action } },
        create: { resource, action, description: `${action} ${resource}` },
        update: {},
      })
      const roles = [...new Set<Role>([
        'SUPER_ADMIN',
        ...(action === 'MANAGE' && resource !== 'inventory' ? ['ADMIN' as Role] : []),
        ...(actionGrants[action] ?? []),
      ])]
      if (roles.length) {
        await db.rolePermission.createMany({
          data: roles.map((role) => ({ role, permissionId: permission.id })),
          skipDuplicates: true,
        })
      }
    }
  }
}

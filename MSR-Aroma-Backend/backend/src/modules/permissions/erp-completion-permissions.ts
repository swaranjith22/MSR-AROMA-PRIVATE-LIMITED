import { PermissionAction, PrismaClient, Role } from '@prisma/client'

const ERP_GRANTS: Record<string, Partial<Record<PermissionAction, Role[]>>> = {
  dashboard: {
    VIEW: [
      'SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE',
      'ACCOUNTANT', 'PURCHASE_MANAGER', 'STOCK_MANAGER', 'PRODUCTION_MANAGER',
      'CA', 'SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER',
    ],
  },
  employees: {
    VIEW: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    CREATE: ['SUPER_ADMIN', 'ADMIN'],
    UPDATE: ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER'],
    MANAGE: ['SUPER_ADMIN', 'ADMIN'],
  },
  orders: {
    VIEW: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'STOCK_MANAGER'],
    CREATE: ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    UPDATE: ['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER', 'SALES_EMPLOYEE'],
    APPROVE: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER'],
    CANCEL: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER'],
  },
  credit_notes: {
    VIEW: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'CA'],
    EXPORT: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'CA'],
  },
  invoices: {
    REJECT: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'SALES_MANAGER'],
    CANCEL: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER'],
  },
  reports: {
    VIEW: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'CA', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'STOCK_MANAGER'],
    EXPORT: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'CA', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'STOCK_MANAGER'],
  },
  communications: {
    VIEW: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT'],
    CREATE: ['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT'],
    UPDATE: ['SUPER_ADMIN', 'ADMIN'],
  },
}

export async function provisionErpCompletionPermissions(db: PrismaClient) {
  for (const [resource, actionGrants] of Object.entries(ERP_GRANTS)) {
    for (const [actionKey, roles] of Object.entries(actionGrants)) {
      const action = actionKey as PermissionAction
      const permission = await db.permission.upsert({
        where: { resource_action: { resource, action } },
        create: { resource, action, description: `${action} ${resource.replaceAll('_', ' ')}` },
        update: {},
      })
      if (roles?.length) {
        await db.rolePermission.createMany({
          data: [...new Set<Role>(roles)].map((role) => ({ role, permissionId: permission.id })),
          skipDuplicates: true,
        })
      }
    }
  }
}

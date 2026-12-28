import { PermissionAction, PrismaClient, Role } from '@prisma/client'

const resources = ['products', 'skus', 'categories', 'brands', 'units', 'pricing', 'tax_configurations'] as const
const actions = [PermissionAction.VIEW, PermissionAction.CREATE, PermissionAction.UPDATE, PermissionAction.MANAGE, PermissionAction.APPROVE] as const
const readers: Role[] = ['GENERAL_MANAGER', 'SALES_MANAGER', 'SALES_EMPLOYEE', 'ACCOUNTANT', 'PURCHASE_MANAGER', 'STOCK_MANAGER', 'PRODUCTION_MANAGER', 'CA', 'SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER']

// Add only missing permissions and mappings; never replace existing assignments.
export async function provisionProductPermissions(db: PrismaClient) {
  for (const resource of resources) for (const action of actions) {
    const permission = await db.permission.upsert({ where: { resource_action: { resource, action } }, create: { resource, action, description: `${action} ${resource}` }, update: {} })
    const roles: Role[] = ['SUPER_ADMIN']
    if (action !== PermissionAction.APPROVE) roles.push('ADMIN')
    if (action === PermissionAction.VIEW) roles.push(...readers)
    if (resource === 'tax_configurations' && action === PermissionAction.APPROVE) roles.push('CA')
    await db.rolePermission.createMany({ data: roles.map((role) => ({ role, permissionId: permission.id })), skipDuplicates: true })
  }
}

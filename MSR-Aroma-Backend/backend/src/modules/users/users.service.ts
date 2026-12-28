import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PermissionAction, Prisma, Role, User } from '@prisma/client'
import { Request } from 'express'
import { randomUUID } from 'node:crypto'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { hashPassword, randomToken } from '../../core'
import { CreateUserDto, UpdatePermissionsDto, UpdateRolePermissionsDto, UpdateRoleDto, UpdateUserDto } from './users.dto'

const PUBLIC_USER_FIELDS = {
  id: true,
  companyId: true,
  employeeId: true,
  email: true,
  mobile: true,
  name: true,
  role: true,
  designation: true,
  department: true,
  branch: true,
  territory: true,
  reportingManagerId: true,
  profileImageUrl: true,
  active: true,
  lastLoginAt: true,
  mustChangePassword: true,
  deactivatedAt: true,
  createdAt: true,
  updatedAt: true,
}

const PRIVILEGED_ROLES: Role[] = ['SUPER_ADMIN', 'ADMIN', 'CA']

@Injectable()
export class UsersService {
  constructor(private readonly db: PrismaService) {}

  async list(actor: AuthenticatedUser, query: Record<string, unknown>) {
    const page = this.integerQuery(query.page, 1, 1, 100000)
    const limit = this.integerQuery(query.limit, 25, 1, 100)
    if (query.role !== undefined && !this.isRole(query.role)) {
      throw new BadRequestException('Unknown role filter.')
    }
    if (query.status !== undefined && query.status !== 'active' && query.status !== 'inactive') {
      throw new BadRequestException('Unknown status filter.')
    }
    if (typeof query.search === 'string' && query.search.length > 120) {
      throw new BadRequestException('Search text is too long.')
    }
    const scope: Prisma.UserWhereInput =
      actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN'
        ? {}
        : actor.role === 'SALES_MANAGER'
          ? { OR: [{ id: actor.id }, { reportingManagerId: actor.id }] }
          : { id: actor.id }
    const and: Prisma.UserWhereInput[] = [scope]
    if (typeof query.search === 'string' && query.search.trim()) {
      const search = query.search.trim()
      and.push({
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { employeeId: { contains: search, mode: 'insensitive' } },
        ],
      })
    }
    if (this.isRole(query.role)) and.push({ role: query.role })
    if (typeof query.department === 'string') and.push({ department: query.department })
    if (typeof query.branch === 'string') and.push({ branch: query.branch })
    if (query.status === 'active') and.push({ active: true, deactivatedAt: null })
    if (query.status === 'inactive') {
      and.push({ OR: [{ active: false }, { deactivatedAt: { not: null } }] })
    }
    const where: Prisma.UserWhereInput = {
      companyId: actor.companyId,
      AND: and,
    }
    const orderBy = this.sortOrder(query.sort)
    const [total, data] = await this.db.$transaction([
      this.db.user.count({ where }),
      this.db.user.findMany({
        where,
        select: PUBLIC_USER_FIELDS,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ])
    return { data, page, limit, total, totalPages: Math.ceil(total / limit) }
  }

  async get(actor: AuthenticatedUser, id: string) {
    const scope =
      actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN'
        ? {}
        : actor.role === 'SALES_MANAGER'
          ? { OR: [{ id: actor.id }, { reportingManagerId: actor.id }] }
          : { id: actor.id }
    const user = await this.db.user.findFirst({
      where: { id, companyId: actor.companyId, ...scope },
      select: {
        ...PUBLIC_USER_FIELDS,
        customerAssignments: { select: { partyId: true } },
        territoryAssignments: { select: { territoryId: true } },
        permissionOverrides: {
          select: { allowed: true, permission: { select: { resource: true, action: true } } },
        },
      },
    })
    if (!user) throw new NotFoundException('User not found.')
    return user
  }

  async create(actor: AuthenticatedUser, input: CreateUserDto, request: Request) {
    this.assertCanAssignRole(actor, input.role)
    if (input.reportingManagerId) await this.ensureManager(actor.companyId, input.reportingManagerId)
    const [existingEmail, assignments] = await Promise.all([
      this.db.user.findUnique({ where: { email: input.email.trim().toLowerCase() } }),
      this.validateAssignments(actor.companyId, input.customerIds ?? [], input.territoryIds ?? []),
    ])
    if (existingEmail) throw new ConflictException('An account already uses this email.')
    const employeeId = input.employeeId?.trim() || await this.generateEmployeeId(actor.companyId)
    const password = randomToken(24)
    const passwordHash = await hashPassword(password)
    const user = await this.db.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          company: { connect: { id: actor.companyId } },
          email: input.email.trim().toLowerCase(),
          employeeId,
          name: input.name.trim(),
          role: input.role,
          passwordHash,
          mustChangePassword: true,
          designation: input.designation?.trim(),
          department: input.department?.trim(),
          branch: input.branch?.trim(),
          territory: input.territory?.trim(),
          ...(input.reportingManagerId ? { reportingManager: { connect: { id: input.reportingManagerId } } } : {}),
          createdBy: { connect: { id: actor.id } },
          customerAssignments: {
            create: assignments.customerIds.map((partyId) => ({
              companyId: actor.companyId,
              party: { connect: { companyId_id: { companyId: actor.companyId, id: partyId } } },
            })),
          },
          territoryAssignments: {
            create: assignments.territoryIds.map((territoryId) => ({ territoryId, companyId: actor.companyId })),
          },
        },
        select: PUBLIC_USER_FIELDS,
      })
      await tx.employeeProfile.create({
        data: {
          employeeCode: employeeId,
          company: { connect: { id: actor.companyId } },
          user: { connect: { companyId_id: { companyId: actor.companyId, id: created.id } } },
        },
      })
      await this.writeAudit(tx, actor, request, 'USER_CREATED', 'User', created.id, undefined, {
        email: created.email,
        employeeId: created.employeeId,
        role: created.role,
      })
      return created
    })
    return { user, initialPassword: password }
  }

  async update(actor: AuthenticatedUser, id: string, input: UpdateUserDto, request: Request) {
    const target = await this.target(actor, id)
    this.assertSensitiveRole(actor, target)
    if (input.reportingManagerId) {
      if (input.reportingManagerId === id) throw new BadRequestException('A user cannot report to themselves.')
      await this.ensureManager(actor.companyId, input.reportingManagerId)
    }
    const assignments = await this.validateAssignments(
      actor.companyId,
      input.customerIds ?? [],
      input.territoryIds ?? [],
    )
    const patch: Prisma.UserUpdateInput = {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile.trim() || null } : {}),
      ...(input.designation !== undefined ? { designation: input.designation.trim() || null } : {}),
      ...(input.department !== undefined ? { department: input.department.trim() || null } : {}),
      ...(input.branch !== undefined ? { branch: input.branch.trim() || null } : {}),
      ...(input.territory !== undefined ? { territory: input.territory.trim() || null } : {}),
      ...(input.reportingManagerId !== undefined
        ? { reportingManager: input.reportingManagerId ? { connect: { id: input.reportingManagerId } } : { disconnect: true } }
        : {}),
      updatedBy: { connect: { id: actor.id } },
    }
    const user = await this.db.$transaction(async (tx) => {
      if (input.reportingManagerId) {
        await this.assertReportingHierarchy(tx, actor.companyId, id, input.reportingManagerId)
      }
      const updated = await tx.user.update({
        where: { id },
        data: patch,
        select: PUBLIC_USER_FIELDS,
      })
      if (input.customerIds !== undefined) {
        await tx.userCustomerAssignment.deleteMany({ where: { userId: id, companyId: actor.companyId } })
        await tx.userCustomerAssignment.createMany({
          data: assignments.customerIds.map((partyId) => ({ userId: id, partyId, companyId: actor.companyId })),
        })
      }
      if (input.territoryIds !== undefined) {
        await tx.userTerritoryAssignment.deleteMany({ where: { userId: id, companyId: actor.companyId } })
        await tx.userTerritoryAssignment.createMany({
          data: assignments.territoryIds.map((territoryId) => ({ userId: id, territoryId, companyId: actor.companyId })),
        })
      }
      await this.writeAudit(tx, actor, request, 'USER_UPDATED', 'User', id, this.safeSnapshot(target), {
        ...this.safeSnapshot(updated),
        ...(input.customerIds !== undefined ? { customerAssignments: assignments.customerIds } : {}),
        ...(input.territoryIds !== undefined ? { territoryAssignments: assignments.territoryIds } : {}),
      })
      return updated
    })
    return user
  }

  async activate(actor: AuthenticatedUser, id: string, request: Request) {
    const target = await this.target(actor, id)
    this.assertSensitiveRole(actor, target)
    const user = await this.db.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: {
          active: true,
          deactivatedAt: null,
          lockedUntil: null,
          failedLoginAttempts: 0,
          updatedBy: { connect: { id: actor.id } },
        },
        select: PUBLIC_USER_FIELDS,
      })
      await this.writeAudit(tx, actor, request, 'USER_ACTIVATED', 'User', id, { active: target.active }, { active: true })
      return updated
    })
    return user
  }

  async deactivate(actor: AuthenticatedUser, id: string, request: Request) {
    if (id === actor.id) throw new BadRequestException('You cannot deactivate your own account.')
    const target = await this.target(actor, id)
    this.assertSensitiveRole(actor, target)
    if (target.role === 'SUPER_ADMIN') await this.ensureAnotherSuperAdmin(actor.companyId, id)
    const user = await this.db.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { active: false, deactivatedAt: new Date(), updatedBy: { connect: { id: actor.id } } },
        select: PUBLIC_USER_FIELDS,
      })
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, actor, request, 'USER_DEACTIVATED', 'User', id, { active: target.active }, { active: false })
      return updated
    })
    return user
  }

  async changeRole(actor: AuthenticatedUser, id: string, input: UpdateRoleDto, request: Request) {
    const target = await this.target(actor, id)
    this.assertCanAssignRole(actor, input.role)
    this.assertSensitiveRole(actor, target)
    if (id === actor.id && input.role !== target.role) throw new ForbiddenException('You cannot change your own role.')
    if (target.role === 'SUPER_ADMIN' && input.role !== 'SUPER_ADMIN') {
      await this.ensureAnotherSuperAdmin(actor.companyId, id)
    }
    const user = await this.db.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: { role: input.role, updatedBy: { connect: { id: actor.id } } },
        select: PUBLIC_USER_FIELDS,
      })
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, actor, request, 'USER_ROLE_CHANGED', 'User', id, { role: target.role }, { role: input.role })
      return updated
    })
    return user
  }

  async changeOverrides(actor: AuthenticatedUser, id: string, input: UpdatePermissionsDto, request: Request) {
    if (actor.role !== 'SUPER_ADMIN') throw new ForbiddenException('Only Super Admin can manage per-user permission overrides.')
    const target = await this.target(actor, id)
    const records = await Promise.all(input.overrides.map(async (override) => {
      const permission = await this.db.permission.findUnique({
        where: { resource_action: { resource: override.resource, action: override.action } },
      })
      if (!permission) throw new BadRequestException(`Unknown permission: ${override.resource}:${override.action}`)
      return { permissionId: permission.id, allowed: override.allowed }
    }))
    await this.db.$transaction(async (tx) => {
      await tx.userPermissionOverride.deleteMany({ where: { userId: id } })
      if (records.length) {
        await tx.userPermissionOverride.createMany({
          data: records.map((record) => ({ userId: id, ...record })),
        })
      }
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, actor, request, 'USER_PERMISSIONS_CHANGED', 'User', id, undefined, {
        userRole: target.role,
        overrides: input.overrides,
      })
    })
    return { updated: records.length }
  }

  async resetPassword(actor: AuthenticatedUser, id: string, request: Request) {
    const target = await this.target(actor, id)
    this.assertSensitiveRole(actor, target)
    const temporaryPassword = randomToken(24)
    const passwordHash = await hashPassword(temporaryPassword)
    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          passwordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: true,
          updatedBy: { connect: { id: actor.id } },
        },
      })
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, actor, request, 'USER_PASSWORD_RESET', 'User', id)
    })
    return { temporaryPassword, mustChangePassword: true }
  }

  async revokeSessions(actor: AuthenticatedUser, id: string, request: Request) {
    const target = await this.target(actor, id)
    this.assertSensitiveRole(actor, target)
    await this.db.$transaction(async (tx) => {
      await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      await this.writeAudit(tx, actor, request, 'USER_SESSIONS_REVOKED', 'User', id)
    })
    return { revoked: true }
  }

  async roles() {
    return Object.values(Role).map((key) => ({ id: key, key, name: key.replaceAll('_', ' ') }))
  }

  async role(id: string) {
    if (!this.isRole(id)) throw new NotFoundException('Role not found.')
    return { id, key: id, name: id.replaceAll('_', ' ') }
  }

  async permissions() {
    return this.db.permission.findMany({ orderBy: [{ resource: 'asc' }, { action: 'asc' }] })
  }

  async rolePermissions(id: string) {
    const role = await this.role(id)
    const permissions = await this.db.rolePermission.findMany({
      where: { role: role.id as Role },
      include: { permission: true },
      orderBy: { permission: { resource: 'asc' } },
    })
    return permissions.map(({ permission }) => permission)
  }

  async updateRolePermissions(actor: AuthenticatedUser, id: string, input: UpdateRolePermissionsDto, request: Request) {
    if (actor.role !== 'SUPER_ADMIN') throw new ForbiddenException('Only Super Admin can change role permissions.')
    const role = await this.role(id)
    const permissions = await this.db.permission.findMany({
      where: { id: { in: input.permissionIds } },
      select: { id: true },
    })
    if (permissions.length !== new Set(input.permissionIds).size) {
      throw new BadRequestException('The request contains an unknown or duplicate permission.')
    }
    await this.db.$transaction(async (tx) => {
      await tx.rolePermission.deleteMany({ where: { role: role.id as Role } })
      if (permissions.length) {
        await tx.rolePermission.createMany({
          data: permissions.map(({ id: permissionId }) => ({ role: role.id as Role, permissionId })),
        })
      }
      await tx.session.updateMany({
        where: { user: { companyId: actor.companyId, role: role.id as Role }, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await tx.refreshToken.updateMany({
        where: { user: { companyId: actor.companyId, role: role.id as Role }, revokedAt: null },
        data: { revokedAt: new Date() },
      })
      await this.writeAudit(tx, actor, request, 'ROLE_PERMISSIONS_CHANGED', 'Role', role.id, undefined, {
        permissionIds: input.permissionIds,
      })
    })
    return this.rolePermissions(id)
  }

  private async target(actor: AuthenticatedUser, id: string) {
    const target = await this.db.user.findFirst({ where: { id, companyId: actor.companyId } })
    if (!target) throw new NotFoundException('User not found.')
    return target
  }

  private assertCanAssignRole(actor: AuthenticatedUser, role: Role) {
    if (PRIVILEGED_ROLES.includes(role) && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can grant privileged roles.')
    }
    if (actor.role === 'ADMIN' && role === 'SUPER_ADMIN') {
      throw new ForbiddenException('Admin cannot grant or promote a Super Admin.')
    }
  }

  private assertSensitiveRole(actor: AuthenticatedUser, target: User) {
    if (PRIVILEGED_ROLES.includes(target.role) && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can manage privileged accounts.')
    }
  }

  private async ensureAnotherSuperAdmin(companyId: string, excludedId: string) {
    const count = await this.db.user.count({
      where: { companyId, role: 'SUPER_ADMIN', active: true, deactivatedAt: null, id: { not: excludedId } },
    })
    if (count < 1) throw new BadRequestException('The last active Super Admin cannot be removed or deactivated.')
  }

  private async ensureManager(companyId: string, id: string) {
    const manager = await this.db.user.findFirst({
      where: { id, companyId, active: true, deactivatedAt: null },
      select: { id: true },
    })
    if (!manager) throw new BadRequestException('Reporting manager must be an active user in the same company.')
  }

  private async assertReportingHierarchy(tx: Prisma.TransactionClient, companyId: string, userId: string, managerId: string) {
    // Serialize hierarchy edits for a company, including concurrent requests
    // that would each look valid before the other transaction commits.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`reporting:${companyId}`}, 0))`
    const seen = new Set<string>()
    let current: string | null = managerId
    while (current) {
      if (current === userId || seen.has(current)) {
        throw new BadRequestException('Reporting hierarchy cannot contain a cycle.')
      }
      seen.add(current)
      const manager: { reportingManagerId: string | null; active: boolean; deactivatedAt: Date | null } | null =
        await tx.user.findFirst({ where: { id: current, companyId }, select: { reportingManagerId: true, active: true, deactivatedAt: true } })
      if (!manager) throw new BadRequestException('Reporting hierarchy must belong to the same company.')
      if (current === managerId && (!manager.active || manager.deactivatedAt)) {
        throw new BadRequestException('Reporting manager must be an active user in the same company.')
      }
      current = manager.reportingManagerId
    }
  }

  private async validateAssignments(companyId: string, customerIds: string[], territoryIds: string[]) {
    const uniqueCustomers = [...new Set(customerIds)]
    const uniqueTerritories = [...new Set(territoryIds)]
    if (uniqueCustomers.length !== customerIds.length || uniqueTerritories.length !== territoryIds.length) {
      throw new BadRequestException('Assignments cannot contain duplicate IDs.')
    }
    if (uniqueCustomers.length) {
      const count = await this.db.party.count({ where: { companyId, id: { in: uniqueCustomers } } })
      if (count !== uniqueCustomers.length) throw new BadRequestException('Customer assignments must belong to the same company.')
    }
    return { customerIds: uniqueCustomers, territoryIds: uniqueTerritories }
  }

  private async generateEmployeeId(companyId: string) {
    for (let attempt = 0; attempt < 10; attempt++) {
      const candidate = `MSR-${new Date().getFullYear()}-${randomUUID().slice(0, 8).toUpperCase()}`
      const found = await this.db.user.findFirst({ where: { companyId, employeeId: candidate }, select: { id: true } })
      if (!found) return candidate
    }
    throw new ConflictException('Unable to allocate a unique employee ID.')
  }

  private async writeAudit(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    request: Request,
    action: string,
    entityType: string,
    entityId: string,
    oldValues?: Record<string, unknown>,
    newValues?: Record<string, unknown>,
  ) {
    await tx.$executeRaw`SELECT set_config('app.company_id', ${actor.companyId}, true)`
    await tx.auditLog.create({
      data: {
        companyId: actor.companyId,
        actorId: actor.id,
        action,
        module: 'users',
        entityType,
        entityId,
        oldValues: oldValues as Prisma.InputJsonValue | undefined,
        newValues: newValues as Prisma.InputJsonValue | undefined,
        requestId: (request as Request & { requestId?: string }).requestId ?? randomUUID(),
        ipAddress: request.ip?.slice(0, 64),
        userAgent: request.headers['user-agent']?.slice(0, 512),
      },
    })
  }

  private safeSnapshot(user: Pick<User, 'id' | 'email' | 'name' | 'role' | 'employeeId' | 'active' | 'department' | 'branch' | 'territory' | 'reportingManagerId'>) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      employeeId: user.employeeId,
      active: user.active,
      department: user.department,
      branch: user.branch,
      territory: user.territory,
      reportingManagerId: user.reportingManagerId,
    }
  }

  private integerQuery(value: unknown, fallback: number, minimum: number, maximum: number) {
    const number = typeof value === 'string' ? Number(value) : fallback
    if (!Number.isInteger(number) || number < minimum || number > maximum) {
      throw new BadRequestException('Pagination value is out of range.')
    }
    return number
  }

  private sortOrder(value: unknown): Prisma.UserOrderByWithRelationInput {
    const [field, direction] = typeof value === 'string' ? value.split(':') : []
    const permitted = ['name', 'email', 'role', 'employeeId', 'createdAt', 'lastLoginAt']
    if (!field) return { createdAt: 'desc' }
    if (!permitted.includes(field) || (direction !== 'asc' && direction !== 'desc')) {
      throw new BadRequestException('Unsupported user sort value.')
    }
    return { [field]: direction } as Prisma.UserOrderByWithRelationInput
  }

  private isRole(value: unknown): value is Role {
    return typeof value === 'string' && Object.values(Role).includes(value as Role)
  }
}

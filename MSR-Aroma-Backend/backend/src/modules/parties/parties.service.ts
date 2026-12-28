import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { Prisma, PartyKind } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { Request } from 'express'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { CreatePartyDto, PartySearchDto, UpdatePartyDto } from './parties.dto'

const PARTY_FIELDS = {
  id: true,
  companyId: true,
  dealerCode: true,
  businessName: true,
  assignedTo: true,
  contactPerson: true,
  mobile: true,
  alternateMobile: true,
  email: true,
  gstin: true,
  billingAddress: true,
  shippingAddress: true,
  state: true,
  district: true,
  city: true,
  pincode: true,
  territory: true,
  dealerType: true,
  parentPartyId: true,
  openingBalancePaise: true,
  openingBalanceDirection: true,
  openingBalanceDate: true,
  creditLimitPaise: true,
  paymentTermsDays: true,
  pricingCategory: true,
  active: true,
  version: true,
  createdAt: true,
  updatedAt: true,
  employee: { select: { id: true, name: true, employeeId: true } },
  parentParty: { select: { id: true, dealerCode: true, businessName: true } },
} satisfies Prisma.PartySelect

type PartyView = Prisma.PartyGetPayload<{ select: typeof PARTY_FIELDS }>

@Injectable()
export class PartiesService {
  constructor(private readonly db: PrismaService) {}

  async list(user: AuthenticatedUser) {
    const where = await this.scope(user)
    const parties = await this.db.party.findMany({
      where,
      select: PARTY_FIELDS,
      orderBy: { dealerCode: 'asc' },
      take: 500,
    })
    return parties.map((party) => this.serialize(party))
  }

  async search(user: AuthenticatedUser, query: PartySearchDto) {
    const conditions: Prisma.PartyWhereInput[] = [await this.scope(user)]
    if (query.search?.trim()) {
      const search = query.search.trim()
      conditions.push({
        OR: [
          { dealerCode: { contains: search, mode: 'insensitive' } },
          { businessName: { contains: search, mode: 'insensitive' } },
          { contactPerson: { contains: search, mode: 'insensitive' } },
          { mobile: { contains: search } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      })
    }
    if (query.state) conditions.push({ state: { equals: query.state, mode: 'insensitive' } })
    if (query.district) conditions.push({ district: { equals: query.district, mode: 'insensitive' } })
    if (query.territory) conditions.push({ territory: { equals: query.territory, mode: 'insensitive' } })
    if (query.assignedTo) conditions.push({ assignedTo: query.assignedTo })
    if (query.dealerType) conditions.push({ dealerType: query.dealerType })
    if (query.active !== undefined) conditions.push({ active: query.active === 'true' })
    const where: Prisma.PartyWhereInput = { AND: conditions }
    const page = query.page
    const limit = query.limit
    const [total, parties] = await this.db.$transaction([
      this.db.party.count({ where }),
      this.db.party.findMany({
        where,
        select: PARTY_FIELDS,
        orderBy: [{ businessName: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
    ])
    return {
      data: parties.map((party) => this.serialize(party)),
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    }
  }

  async get(user: AuthenticatedUser, id: string) {
    const party = await this.db.party.findFirst({
      where: { AND: [await this.scope(user), { id }] },
      select: PARTY_FIELDS,
    })
    if (!party) throw new NotFoundException('Dealer not found.')
    return this.serialize(party)
  }

  async create(user: AuthenticatedUser, input: CreatePartyDto, request: Request) {
    const party = await this.db.$transaction(async (tx) => {
      await this.lockHierarchy(tx, user.companyId)
      const assignedTo = await this.validateAssignee(tx, user, input.assignedTo)
      await this.validateParent(tx, user.companyId, input.parentPartyId, undefined)
      const fields = this.fields(input)
      try {
        const created = await tx.party.create({
          data: {
            ...fields,
            companyId: user.companyId,
            dealerCode: `DLR-${randomUUID().replaceAll('-', '').slice(0, 12).toUpperCase()}`,
            assignedTo,
            businessName: input.businessName.trim(),
            openingBalancePaise: BigInt(input.openingBalancePaise ?? 0),
            creditLimitPaise: BigInt(input.creditLimitPaise ?? 0),
            openingBalanceDate: input.openingBalanceDate ? new Date(input.openingBalanceDate) : null,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
          select: PARTY_FIELDS,
        })
        if (created.openingBalancePaise > 0n) {
          await tx.customerLedgerEntry.create({
            data: {
              companyId: user.companyId,
              dealerId: created.id,
              kind: 'OPENING_BALANCE',
              debitPaise: created.openingBalanceDirection === 'DEBIT' ? created.openingBalancePaise : 0n,
              creditPaise: created.openingBalanceDirection === 'CREDIT' ? created.openingBalancePaise : 0n,
              sourceType: 'OPENING_BALANCE',
              sourceId: created.id,
              idempotencyKey: `opening:${created.id}`,
              description: 'Dealer opening balance',
              createdById: user.id,
              createdAt: created.openingBalanceDate ?? created.createdAt,
            },
          })
        }
        await this.audit(tx, user, request, 'DEALER_CREATED', created.id, {
          dealerCode: created.dealerCode,
          businessName: created.businessName,
        })
        return created
      } catch (error) {
        this.throwUniqueConflict(error)
        throw error
      }
    })
    return this.serialize(party)
  }

  async update(user: AuthenticatedUser, id: string, input: UpdatePartyDto, request: Request) {
    if (
      input.openingBalancePaise !== undefined ||
      input.openingBalanceDirection !== undefined ||
      input.openingBalanceDate !== undefined
    ) {
      throw new BadRequestException('Opening balance is immutable after dealer creation; post a ledger adjustment instead.')
    }
    const party = await this.db.$transaction(async (tx) => {
      await this.lockHierarchy(tx, user.companyId)
      const existing = await tx.party.findFirst({
        where: { AND: [await this.scope(user), { id }] },
        select: { id: true, version: true },
      })
      if (!existing) throw new NotFoundException('Dealer not found.')
      if (input.assignedTo != null) await this.validateAssignee(tx, user, input.assignedTo)
      await this.validateParent(tx, user.companyId, input.parentPartyId, id)

      const { version, openingBalancePaise, creditLimitPaise, openingBalanceDate, ...fields } = input
      try {
        const changed = await tx.party.updateMany({
          where: { id, companyId: user.companyId, version },
          data: {
            ...this.fields(fields),
            ...(fields.assignedTo ? { assignedTo: fields.assignedTo } : {}),
            ...(fields.active != null ? { active: fields.active } : {}),
            ...(openingBalancePaise != null ? { openingBalancePaise: BigInt(openingBalancePaise) } : {}),
            ...(creditLimitPaise != null ? { creditLimitPaise: BigInt(creditLimitPaise) } : {}),
            ...(openingBalanceDate !== undefined ? { openingBalanceDate: openingBalanceDate ? new Date(openingBalanceDate) : null } : {}),
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        })
        if (!changed.count) throw new ConflictException('Dealer was changed by another user. Reload and try again.')
        const updated = await tx.party.findFirstOrThrow({
          where: { id, companyId: user.companyId },
          select: PARTY_FIELDS,
        })
        await this.audit(tx, user, request, 'DEALER_UPDATED', id, {
          previousVersion: existing.version,
          version: updated.version,
        })
        return updated
      } catch (error) {
        this.throwUniqueConflict(error)
        throw error
      }
    })
    return this.serialize(party)
  }

  private fields(input: Partial<CreatePartyDto | UpdatePartyDto>) {
    return {
      ...(input.businessName != null ? { businessName: input.businessName.trim() } : {}),
      ...(input.contactPerson !== undefined ? { contactPerson: input.contactPerson?.trim() ?? '' } : {}),
      ...(input.mobile !== undefined ? { mobile: input.mobile?.trim() || null } : {}),
      ...(input.alternateMobile !== undefined ? { alternateMobile: input.alternateMobile?.trim() || null } : {}),
      ...(input.email !== undefined ? { email: input.email?.trim().toLowerCase() || null } : {}),
      ...(input.gstin !== undefined ? { gstin: input.gstin?.trim().toUpperCase() || null } : {}),
      ...(input.billingAddress !== undefined ? { billingAddress: input.billingAddress?.trim() ?? '' } : {}),
      ...(input.shippingAddress !== undefined ? { shippingAddress: input.shippingAddress?.trim() ?? '' } : {}),
      ...(input.state !== undefined ? { state: input.state?.trim() || null } : {}),
      ...(input.district !== undefined ? { district: input.district?.trim() || null } : {}),
      ...(input.city !== undefined ? { city: input.city?.trim() || null } : {}),
      ...(input.pincode !== undefined ? { pincode: input.pincode?.trim() || null } : {}),
      ...(input.territory !== undefined ? { territory: input.territory?.trim() || null } : {}),
      ...(input.dealerType != null ? { dealerType: input.dealerType } : {}),
      ...(input.parentPartyId !== undefined ? { parentPartyId: input.parentPartyId?.trim() || null } : {}),
      ...(input.openingBalanceDirection != null ? { openingBalanceDirection: input.openingBalanceDirection } : {}),
      ...(input.paymentTermsDays != null ? { paymentTermsDays: input.paymentTermsDays } : {}),
      ...(input.pricingCategory != null ? { pricingCategory: input.pricingCategory } : {}),
    }
  }

  private async validateAssignee(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    requestedId?: string,
  ) {
    const assignedTo = requestedId ?? actor.id
    if (!['SUPER_ADMIN', 'ADMIN'].includes(actor.role) && assignedTo !== actor.id) {
      throw new ForbiddenException('You can only assign a dealer to yourself.')
    }
    const assignee = await tx.user.findFirst({
      where: { id: assignedTo, companyId: actor.companyId, active: true },
      select: { id: true },
    })
    if (!assignee) throw new BadRequestException('Assigned employee is inactive or outside your company.')
    return assignedTo
  }

  private async validateParent(
    tx: Prisma.TransactionClient,
    companyId: string,
    parentPartyId: string | undefined,
    partyId: string | undefined,
  ) {
    let currentId = parentPartyId?.trim() || null
    const visited = new Set<string>()
    for (let depth = 0; currentId && depth < 512; depth += 1) {
      if (currentId === partyId) throw new BadRequestException('Dealer hierarchy cannot contain a cycle.')
      if (visited.has(currentId)) throw new BadRequestException('The selected parent is in an invalid hierarchy.')
      visited.add(currentId)
      const parent = await tx.party.findFirst({
        where: { id: currentId, companyId, active: true },
        select: { parentPartyId: true },
      })
      if (!parent) throw new BadRequestException('Parent dealer is inactive or outside your company.')
      currentId = parent.parentPartyId
    }
    if (currentId) throw new BadRequestException('Dealer hierarchy exceeds the supported depth.')
  }

  private async lockHierarchy(tx: Prisma.TransactionClient, companyId: string) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${companyId}, 0))::text AS locked`
  }

  private async audit(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    request: Request,
    action: string,
    entityId: string,
    newValues: Prisma.InputJsonObject,
  ) {
    const requestId = (request as Request & { requestId?: string }).requestId
    await tx.auditLog.create({
      data: {
        companyId: actor.companyId,
        actorId: actor.id,
        action,
        module: 'parties',
        entityType: 'Party',
        entityId,
        requestId: requestId ?? randomUUID(),
        ipAddress: request.ip,
        userAgent: request.get('user-agent'),
        newValues,
      },
    })
  }

  private throwUniqueConflict(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('Dealer code or GSTIN already exists.')
    }
  }

  private serialize(party: PartyView) {
    return {
      ...party,
      openingBalancePaise: party.openingBalancePaise.toString(),
      creditLimitPaise: party.creditLimitPaise.toString(),
    }
  }

  private async scope(user: AuthenticatedUser): Promise<Prisma.PartyWhereInput> {
    if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
      return { companyId: user.companyId }
    }
    const assigned = await this.db.userCustomerAssignment.findMany({
      where: { companyId: user.companyId, userId: user.id },
      select: { partyId: true },
    })
    const assignedIds = assigned.map(({ partyId }) => partyId)
    const teamIds = user.role === 'SALES_MANAGER'
      ? (await this.db.user.findMany({
          where: { companyId: user.companyId, reportingManagerId: user.id, active: true },
          select: { id: true },
        })).map(({ id }) => id)
      : []
    const assignees = [user.id, ...teamIds]
    return {
      companyId: user.companyId,
      OR: [
        ...(assignedIds.length ? [{ id: { in: assignedIds } }] : []),
        { assignedTo: { in: assignees } },
      ],
    }
  }
}

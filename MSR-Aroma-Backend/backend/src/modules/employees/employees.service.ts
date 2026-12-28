import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common'
import { InvoiceStatus, PaymentStatus, Prisma, ReturnStatus, Role } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { Request } from 'express'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { hashPassword, randomToken } from '../../core'
import { provisionErpCompletionPermissions } from '../permissions/erp-completion-permissions'
import {
  AssignEmployeeDealersDto,
  CreateEmployeeDto,
  EmployeeListQueryDto,
  EmployeeSummaryQueryDto,
  UpdateEmployeeDto,
  UpdateEmployeeTargetDto,
} from './employees.dto'

const PARTNER_ROLES = new Set<Role>(['SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER'])
const PRIVILEGED_ROLES = new Set<Role>(['SUPER_ADMIN', 'ADMIN', 'CA'])
const COMPANY_ADMIN_ROLES = new Set<Role>(['SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER'])

const EMPLOYEE_SELECT = {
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
  active: true,
  deactivatedAt: true,
  createdAt: true,
  updatedAt: true,
  reportingManager: { select: { id: true, name: true, employeeId: true } },
  employeeProfile: {
    select: {
      id: true,
      employeeCode: true,
      joiningDate: true,
      status: true,
      monthlyTargetPaise: true,
    },
  },
  territoryAssignments: { select: { territoryId: true } },
  customerAssignments: { select: { partyId: true } },
} satisfies Prisma.UserSelect

@Injectable()
export class EmployeesService implements OnModuleInit {
  constructor(private readonly db: PrismaService) {}

  async onModuleInit() {
    try {
      await provisionErpCompletionPermissions(this.db)
    } catch {
      // Ignore during read-only schema initialization or pre-migration checks
    }
  }

  private assertNotPartner(actor: AuthenticatedUser) {
    if (PARTNER_ROLES.has(actor.role as Role)) {
      throw new ForbiddenException('Partner accounts cannot access internal employee records.')
    }
  }

  private async scopeWhere(actor: AuthenticatedUser): Promise<Prisma.UserWhereInput> {
    this.assertNotPartner(actor)
    const base: Prisma.UserWhereInput = {
      companyId: actor.companyId,
      role: { notIn: Array.from(PARTNER_ROLES) },
    }
    if (COMPANY_ADMIN_ROLES.has(actor.role as Role)) {
      return base
    }
    if (actor.role === 'SALES_MANAGER') {
      return {
        ...base,
        OR: [{ id: actor.id }, { reportingManagerId: actor.id }],
      }
    }
    return { ...base, id: actor.id }
  }

  private currentYearMonth(explicit?: string): string {
    if (explicit) return explicit
    const now = new Date()
    return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
  }

  private monthBounds(yearMonth: string): { start: Date; end: Date } {
    const [year, month] = yearMonth.split('-').map(Number)
    const start = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0, 0))
    const end = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0))
    return { start, end }
  }

  private dateRangeForPreset(preset = 'this_month', fromDate?: string, toDate?: string): { from?: Date; to?: Date } {
    const now = new Date()
    const startOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0))
    const endOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999))
    switch (preset) {
      case 'today':
        return { from: startOfDay(now), to: endOfDay(now) }
      case 'yesterday': {
        const y = new Date(now)
        y.setUTCDate(y.getUTCDate() - 1)
        return { from: startOfDay(y), to: endOfDay(y) }
      }
      case 'this_week': {
        const start = startOfDay(now)
        const day = start.getUTCDay()
        const diff = (day + 6) % 7
        start.setUTCDate(start.getUTCDate() - diff)
        return { from: start, to: endOfDay(now) }
      }
      case 'this_month':
        return {
          from: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)),
          to: endOfDay(now),
        }
      case 'last_month': {
        const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1, 0, 0, 0, 0))
        const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999))
        return { from: start, to: end }
      }
      case 'financial_year': {
        const fyStartYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
        return {
          from: new Date(Date.UTC(fyStartYear, 3, 1, 0, 0, 0, 0)),
          to: endOfDay(now),
        }
      }
      case 'custom':
        return {
          from: fromDate ? new Date(`${fromDate.slice(0, 10)}T00:00:00.000Z`) : undefined,
          to: toDate ? new Date(`${toDate.slice(0, 10)}T23:59:59.999Z`) : undefined,
        }
      default:
        return {}
    }
  }

  private async employeeDealerMap(companyId: string, userIds: string[]) {
    if (!userIds.length) return new Map<string, Set<string>>()
    const [assignments, ownedParties] = await Promise.all([
      this.db.userCustomerAssignment.findMany({
        where: { companyId, userId: { in: userIds } },
        select: { userId: true, partyId: true },
      }),
      this.db.party.findMany({
        where: { companyId, assignedTo: { in: userIds } },
        select: { id: true, assignedTo: true },
      }),
    ])
    const map = new Map<string, Set<string>>()
    for (const userId of userIds) map.set(userId, new Set<string>())
    for (const row of assignments) map.get(row.userId)?.add(row.partyId)
    for (const row of ownedParties) map.get(row.assignedTo)?.add(row.id)
    return map
  }

  private async computeMetricsForUsers(companyId: string, userIds: string[], yearMonth: string) {
    if (!userIds.length) return new Map<string, {
      monthlyTargetPaise: bigint
      approvedSalesPaise: bigint
      pendingSalesPaise: bigint
      approvedCollectionsPaise: bigint
      pendingCollectionsPaise: bigint
      dealerOutstandingPaise: bigint
      assignedDealerCount: number
      pendingSubmissionsCount: number
      achievementPercent: number
    }>()
    const { start, end } = this.monthBounds(yearMonth)
    const dealerMap = await this.employeeDealerMap(companyId, userIds)
    const allDealerIds = [...new Set([...dealerMap.values()].flatMap((set) => [...set]))]

    const [targets, invoices, payments, returns, ledgerEntries] = await Promise.all([
      this.db.employeeMonthlyTarget.findMany({
        where: { companyId, userId: { in: userIds }, yearMonth },
      }),
      this.db.invoice.findMany({
        where: {
          companyId,
          OR: [
            { createdById: { in: userIds } },
            ...(allDealerIds.length ? [{ dealerId: { in: allDealerIds } }] : []),
          ],
        },
        select: { id: true, dealerId: true, createdById: true, status: true, totalPaise: true, approvedAt: true, createdAt: true },
      }),
      this.db.payment.findMany({
        where: {
          companyId,
          OR: [
            { createdById: { in: userIds } },
            ...(allDealerIds.length ? [{ dealerId: { in: allDealerIds } }] : []),
          ],
        },
        select: { id: true, dealerId: true, createdById: true, status: true, amountPaise: true, collectedAt: true, createdAt: true },
      }),
      this.db.salesReturn.findMany({
        where: {
          companyId,
          status: ReturnStatus.PENDING_APPROVAL,
          createdById: { in: userIds },
        },
        select: { id: true, createdById: true },
      }),
      allDealerIds.length
        ? this.db.customerLedgerEntry.findMany({
            where: { companyId, dealerId: { in: allDealerIds } },
            select: { dealerId: true, debitPaise: true, creditPaise: true },
          })
        : Promise.resolve([]),
    ])

    const targetByUser = new Map(targets.map((row) => [row.userId, row.targetPaise]))
    const balanceByDealer = new Map<string, bigint>()
    for (const entry of ledgerEntries) {
      balanceByDealer.set(entry.dealerId, (balanceByDealer.get(entry.dealerId) ?? 0n) + entry.debitPaise - entry.creditPaise)
    }

    const result = new Map<string, {
      monthlyTargetPaise: bigint
      approvedSalesPaise: bigint
      pendingSalesPaise: bigint
      approvedCollectionsPaise: bigint
      pendingCollectionsPaise: bigint
      dealerOutstandingPaise: bigint
      assignedDealerCount: number
      pendingSubmissionsCount: number
      achievementPercent: number
    }>()

    for (const userId of userIds) {
      const ownedDealers = dealerMap.get(userId) ?? new Set<string>()
      let approvedSalesPaise = 0n
      let pendingSalesPaise = 0n
      let approvedCollectionsPaise = 0n
      let pendingCollectionsPaise = 0n
      let pendingSubmissionsCount = 0

      for (const inv of invoices) {
        if (inv.createdById !== userId && !ownedDealers.has(inv.dealerId)) continue
        const effectiveDate = inv.approvedAt ?? inv.createdAt
        const inMonth = effectiveDate >= start && effectiveDate < end
        if (inv.status === InvoiceStatus.APPROVED && inMonth) {
          approvedSalesPaise += inv.totalPaise
        } else if (
          inv.status === InvoiceStatus.PENDING_APPROVAL ||
          inv.status === InvoiceStatus.PENDING_DISCOUNT_APPROVAL
        ) {
          pendingSalesPaise += inv.totalPaise
          pendingSubmissionsCount += 1
        }
      }

      for (const pay of payments) {
        if (pay.createdById !== userId && !ownedDealers.has(pay.dealerId)) continue
        const inMonth = pay.collectedAt >= start && pay.collectedAt < end
        if (pay.status === PaymentStatus.APPROVED && inMonth) {
          approvedCollectionsPaise += pay.amountPaise
        } else if (
          pay.status === PaymentStatus.PENDING_APPROVAL ||
          pay.status === PaymentStatus.AWAITING_CLEARANCE
        ) {
          pendingCollectionsPaise += pay.amountPaise
          pendingSubmissionsCount += 1
        }
      }

      for (const ret of returns) {
        if (ret.createdById === userId) pendingSubmissionsCount += 1
      }

      let dealerOutstandingPaise = 0n
      for (const dealerId of ownedDealers) {
        dealerOutstandingPaise += balanceByDealer.get(dealerId) ?? 0n
      }

      const monthlyTargetPaise = targetByUser.get(userId) ?? 0n
      result.set(userId, {
        monthlyTargetPaise,
        approvedSalesPaise,
        pendingSalesPaise,
        approvedCollectionsPaise,
        pendingCollectionsPaise,
        dealerOutstandingPaise,
        assignedDealerCount: ownedDealers.size,
        pendingSubmissionsCount,
        achievementPercent: monthlyTargetPaise > 0n
          ? Number((Number(approvedSalesPaise) / Number(monthlyTargetPaise) * 100).toFixed(1))
          : 0,
      })
    }
    return result
  }

  async list(actor: AuthenticatedUser, query: EmployeeListQueryDto) {
    const scope = await this.scopeWhere(actor)
    const yearMonth = this.currentYearMonth(query.yearMonth)
    const conditions: Prisma.UserWhereInput[] = [scope]
    if (query.search?.trim()) {
      const s = query.search.trim()
      conditions.push({
        OR: [
          { name: { contains: s, mode: 'insensitive' } },
          { email: { contains: s, mode: 'insensitive' } },
          { employeeId: { contains: s, mode: 'insensitive' } },
          { territory: { contains: s, mode: 'insensitive' } },
        ],
      })
    }
    if (query.role) {
      if (PARTNER_ROLES.has(query.role)) throw new BadRequestException('Cannot filter partner roles in employee directory.')
      conditions.push({ role: query.role })
    }
    if (query.department) conditions.push({ department: { equals: query.department, mode: 'insensitive' } })
    if (query.territory) conditions.push({ territory: { equals: query.territory, mode: 'insensitive' } })
    if (query.status === 'active') conditions.push({ active: true, deactivatedAt: null })
    if (query.status === 'inactive') conditions.push({ OR: [{ active: false }, { deactivatedAt: { not: null } }] })

    const where: Prisma.UserWhereInput = { AND: conditions }
    const [total, users] = await this.db.$transaction([
      this.db.user.count({ where }),
      this.db.user.findMany({
        where,
        select: EMPLOYEE_SELECT,
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])

    const metricsMap = await this.computeMetricsForUsers(actor.companyId, users.map((u) => u.id), yearMonth)
    const data = users.map((user) => {
      const m = metricsMap.get(user.id)
      const fallbackTarget = user.employeeProfile?.monthlyTargetPaise ?? 0n
      const target = m && m.monthlyTargetPaise > 0n ? m.monthlyTargetPaise : fallbackTarget
      const pct = target > 0n && m
        ? Number((Number(m.approvedSalesPaise) / Number(target) * 100).toFixed(1))
        : 0
      return this.serializeEmployee(user, {
        monthlyTargetPaise: target.toString(),
        approvedSalesPaise: (m?.approvedSalesPaise ?? 0n).toString(),
        pendingSalesPaise: (m?.pendingSalesPaise ?? 0n).toString(),
        approvedCollectionsPaise: (m?.approvedCollectionsPaise ?? 0n).toString(),
        pendingCollectionsPaise: (m?.pendingCollectionsPaise ?? 0n).toString(),
        dealerOutstandingPaise: (m?.dealerOutstandingPaise ?? 0n).toString(),
        assignedDealerCount: m?.assignedDealerCount ?? 0,
        pendingSubmissionsCount: m?.pendingSubmissionsCount ?? 0,
        achievementPercent: pct,
        yearMonth,
      })
    })
    return { data, page: query.page, limit: query.limit, total, totalPages: Math.ceil(total / query.limit) }
  }

  async get(actor: AuthenticatedUser, id: string, yearMonthParam?: string) {
    const scope = await this.scopeWhere(actor)
    const yearMonth = this.currentYearMonth(yearMonthParam)
    const user = await this.db.user.findFirst({
      where: { AND: [scope, { id }] },
      select: EMPLOYEE_SELECT,
    })
    if (!user) throw new NotFoundException('Employee not found or outside your authorization scope.')

    const dealerIds = [
      ...new Set([
        ...user.customerAssignments.map((a) => a.partyId),
        ...(await this.db.party.findMany({
          where: { companyId: actor.companyId, assignedTo: user.id },
          select: { id: true },
        })).map((p) => p.id),
      ]),
    ]
    const [metricsMap, dealers, ledgerEntries, recentInvoices, recentPayments, recentReturns] = await Promise.all([
      this.computeMetricsForUsers(actor.companyId, [user.id], yearMonth),
      dealerIds.length
        ? this.db.party.findMany({
            where: { companyId: actor.companyId, id: { in: dealerIds } },
            select: {
              id: true, dealerCode: true, businessName: true, dealerType: true,
              city: true, state: true, territory: true, creditLimitPaise: true, active: true,
            },
            orderBy: { businessName: 'asc' },
          })
        : Promise.resolve([]),
      dealerIds.length
        ? this.db.customerLedgerEntry.findMany({
            where: { companyId: actor.companyId, dealerId: { in: dealerIds } },
            select: { dealerId: true, debitPaise: true, creditPaise: true },
          })
        : Promise.resolve([]),
      this.db.invoice.findMany({
        where: {
          companyId: actor.companyId,
          OR: [{ createdById: user.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
        },
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      this.db.payment.findMany({
        where: {
          companyId: actor.companyId,
          OR: [{ createdById: user.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
        },
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true } } },
        orderBy: { collectedAt: 'desc' },
        take: 25,
      }),
      this.db.salesReturn.findMany({
        where: {
          companyId: actor.companyId,
          OR: [{ createdById: user.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
        },
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true } },
          invoice: { select: { id: true, invoiceNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
    ])

    const m = metricsMap.get(user.id)
    const fallbackTarget = user.employeeProfile?.monthlyTargetPaise ?? 0n
    const target = m && m.monthlyTargetPaise > 0n ? m.monthlyTargetPaise : fallbackTarget
    const balanceByDealer = new Map<string, bigint>()
    for (const row of ledgerEntries) {
      balanceByDealer.set(row.dealerId, (balanceByDealer.get(row.dealerId) ?? 0n) + row.debitPaise - row.creditPaise)
    }

    return {
      ...this.serializeEmployee(user, {
        monthlyTargetPaise: target.toString(),
        approvedSalesPaise: (m?.approvedSalesPaise ?? 0n).toString(),
        pendingSalesPaise: (m?.pendingSalesPaise ?? 0n).toString(),
        approvedCollectionsPaise: (m?.approvedCollectionsPaise ?? 0n).toString(),
        pendingCollectionsPaise: (m?.pendingCollectionsPaise ?? 0n).toString(),
        dealerOutstandingPaise: (m?.dealerOutstandingPaise ?? 0n).toString(),
        assignedDealerCount: dealers.length,
        pendingSubmissionsCount: m?.pendingSubmissionsCount ?? 0,
        achievementPercent: target > 0n && m
          ? Number((Number(m.approvedSalesPaise) / Number(target) * 100).toFixed(1))
          : 0,
        yearMonth,
      }),
      assignedDealers: dealers.map((d) => ({
        ...d,
        creditLimitPaise: d.creditLimitPaise.toString(),
        outstandingPaise: (balanceByDealer.get(d.id) ?? 0n).toString(),
      })),
      recentInvoices: recentInvoices.map((inv) => ({
        ...inv,
        taxablePaise: inv.taxablePaise.toString(),
        discountPaise: inv.discountPaise.toString(),
        gstPaise: inv.gstPaise.toString(),
        totalPaise: inv.totalPaise.toString(),
      })),
      recentPayments: recentPayments.map((pay) => ({
        ...pay,
        amountPaise: pay.amountPaise.toString(),
      })),
      recentReturns: recentReturns.map((ret) => ({
        ...ret,
        totalPaise: ret.totalPaise.toString(),
      })),
    }
  }

  async mySummary(actor: AuthenticatedUser, query: EmployeeSummaryQueryDto) {
    this.assertNotPartner(actor)
    const { from, to } = this.dateRangeForPreset(query.datePreset ?? 'this_month', query.fromDate, query.toDate)
    const yearMonth = this.currentYearMonth()
    const profile = await this.get(actor, actor.id, yearMonth)

    const dealerIds = profile.assignedDealers.map((d) => d.id)
    const dateFilter = (field: 'createdAt' | 'collectedAt') =>
      from || to
        ? { [field]: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } }
        : {}

    const [invoices, payments, returns, skuLines] = await Promise.all([
      this.db.invoice.findMany({
        where: {
          companyId: actor.companyId,
          OR: [{ createdById: actor.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
          ...dateFilter('createdAt'),
        },
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.payment.findMany({
        where: {
          companyId: actor.companyId,
          OR: [{ createdById: actor.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
          ...dateFilter('collectedAt'),
        },
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true } } },
        orderBy: { collectedAt: 'desc' },
      }),
      this.db.salesReturn.findMany({
        where: {
          companyId: actor.companyId,
          OR: [{ createdById: actor.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
          ...dateFilter('createdAt'),
        },
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true } },
          invoice: { select: { id: true, invoiceNumber: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.db.invoiceItem.findMany({
        where: {
          companyId: actor.companyId,
          invoice: {
            companyId: actor.companyId,
            status: InvoiceStatus.APPROVED,
            OR: [{ createdById: actor.id }, ...(dealerIds.length ? [{ dealerId: { in: dealerIds } }] : [])],
            ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
        },
        include: {
          sku: { select: { id: true, code: true, packSize: true, product: { select: { id: true, name: true } } } },
        },
      }),
    ])

    let rangeApprovedSales = 0n
    let rangePendingBills = 0n
    let rangeApprovedCollections = 0n
    let rangePendingCollections = 0n
    let rangeReturns = 0n

    for (const inv of invoices) {
      if (inv.status === InvoiceStatus.APPROVED) rangeApprovedSales += inv.totalPaise
      else if (inv.status === InvoiceStatus.PENDING_APPROVAL || inv.status === InvoiceStatus.PENDING_DISCOUNT_APPROVAL) {
        rangePendingBills += inv.totalPaise
      }
    }
    for (const pay of payments) {
      if (pay.status === PaymentStatus.APPROVED) rangeApprovedCollections += pay.amountPaise
      else if (pay.status === PaymentStatus.PENDING_APPROVAL || pay.status === PaymentStatus.AWAITING_CLEARANCE) {
        rangePendingCollections += pay.amountPaise
      }
    }
    for (const ret of returns) {
      if (ret.status === ReturnStatus.APPROVED) rangeReturns += ret.totalPaise
    }

    const skuAgg = new Map<string, {
      skuId: string
      skuCode: string
      productName: string
      packSize: string
      quantity: Prisma.Decimal
      netSalesPaise: bigint
    }>()
    for (const line of skuLines) {
      const existing = skuAgg.get(line.skuId) ?? {
        skuId: line.skuId,
        skuCode: line.sku.code,
        productName: line.sku.product.name,
        packSize: line.sku.packSize.toString(),
        quantity: new Prisma.Decimal(0),
        netSalesPaise: 0n,
      }
      existing.quantity = existing.quantity.plus(line.quantity)
      existing.netSalesPaise += line.totalPaise
      skuAgg.set(line.skuId, existing)
    }

    return {
      employee: profile,
      kpis: {
        approvedSalesPaise: rangeApprovedSales.toString(),
        pendingBillsPaise: rangePendingBills.toString(),
        approvedCollectionsPaise: rangeApprovedCollections.toString(),
        pendingCollectionsPaise: rangePendingCollections.toString(),
        salesReturnsPaise: rangeReturns.toString(),
        dealerOutstandingPaise: profile.metrics.dealerOutstandingPaise,
        totalDealers: profile.assignedDealers.length,
        monthlyTargetPaise: profile.metrics.monthlyTargetPaise,
        monthlyAchievedPaise: profile.metrics.approvedSalesPaise,
        achievementPercent: profile.metrics.achievementPercent,
      },
      skuPerformance: [...skuAgg.values()].map((item) => ({
        ...item,
        quantity: item.quantity.toString(),
        netSalesPaise: item.netSalesPaise.toString(),
      })),
      submissions: [
        ...invoices.map((inv) => ({
          id: inv.id,
          number: inv.invoiceNumber,
          type: 'INVOICE' as const,
          dealerId: inv.dealerId,
          dealerName: inv.dealer.businessName,
          amountPaise: inv.totalPaise.toString(),
          status: inv.status,
          rejectionReason: inv.rejectionReason,
          date: (inv.submittedAt ?? inv.createdAt).toISOString(),
        })),
        ...payments.map((pay) => ({
          id: pay.id,
          number: pay.receiptNumber,
          type: 'PAYMENT' as const,
          dealerId: pay.dealerId,
          dealerName: pay.dealer.businessName,
          amountPaise: pay.amountPaise.toString(),
          status: pay.status,
          rejectionReason: pay.rejectionReason ?? pay.bouncedReason,
          date: pay.collectedAt.toISOString(),
        })),
        ...returns.map((ret) => ({
          id: ret.id,
          number: ret.creditNoteNumber,
          type: 'RETURN' as const,
          dealerId: ret.dealerId,
          dealerName: ret.dealer.businessName,
          amountPaise: ret.totalPaise.toString(),
          status: ret.status,
          rejectionReason: ret.rejectionReason,
          date: ret.createdAt.toISOString(),
        })),
      ].sort((a, b) => b.date.localeCompare(a.date)),
    }
  }

  async create(actor: AuthenticatedUser, input: CreateEmployeeDto, request: Request) {
    if (!['SUPER_ADMIN', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Only administrators can create employee accounts.')
    }
    if (PARTNER_ROLES.has(input.role)) {
      throw new BadRequestException('Partner accounts must be managed via Party / User management.')
    }
    if (PRIVILEGED_ROLES.has(input.role) && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can create privileged accounts.')
    }
    const email = input.email.trim().toLowerCase()
    const [existingEmail, validDealers] = await Promise.all([
      this.db.user.findUnique({ where: { email } }),
      this.validateDealers(actor.companyId, input.dealerIds ?? []),
    ])
    if (existingEmail) throw new ConflictException('An account already uses this email.')
    if (input.reportingManagerId) await this.ensureManager(actor.companyId, input.reportingManagerId)

    const employeeId = input.employeeId?.trim() || await this.generateEmployeeCode(actor.companyId)
    const password = randomToken(24)
    const passwordHash = await hashPassword(password)
    const targetPaise = BigInt(input.monthlyTargetPaise ?? '0')
    const yearMonth = this.currentYearMonth()

    try {
      const created = await this.db.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            company: { connect: { id: actor.companyId } },
            email,
            employeeId,
            name: input.name.trim(),
            mobile: input.mobile?.trim() || null,
            role: input.role,
            passwordHash,
            mustChangePassword: true,
            designation: input.designation?.trim() || null,
            department: input.department?.trim() || null,
            branch: input.branch?.trim() || null,
            territory: input.territory?.trim() || null,
            ...(input.reportingManagerId ? { reportingManager: { connect: { id: input.reportingManagerId } } } : {}),
            createdBy: { connect: { id: actor.id } },
            customerAssignments: {
              create: validDealers.map((partyId) => ({
                companyId: actor.companyId,
                party: { connect: { companyId_id: { companyId: actor.companyId, id: partyId } } },
              })),
            },
            territoryAssignments: {
              create: (input.territoryIds ?? []).map((t) => ({ companyId: actor.companyId, territoryId: t.trim() })).filter((t) => t.territoryId),
            },
          },
          select: EMPLOYEE_SELECT,
        })
        await tx.employeeProfile.create({
          data: {
            companyId: actor.companyId,
            userId: user.id,
            employeeCode: employeeId,
            joiningDate: input.joiningDate ? new Date(input.joiningDate) : null,
            monthlyTargetPaise: targetPaise,
            status: 'active',
          },
        })
        await tx.employeeMonthlyTarget.create({
          data: {
            companyId: actor.companyId,
            userId: user.id,
            yearMonth,
            targetPaise,
            updatedById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'EMPLOYEE_CREATED', user.id, {
          email: user.email,
          employeeId: user.employeeId,
          role: user.role,
          monthlyTargetPaise: targetPaise.toString(),
        })
        return user
      })
      const detail = await this.get(actor, created.id, yearMonth)
      return { employee: detail, initialPassword: password }
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Employee ID or email already exists.')
      }
      throw error
    }
  }

  async update(actor: AuthenticatedUser, id: string, input: UpdateEmployeeDto, request: Request) {
    if (!['SUPER_ADMIN', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Only administrators can update employee profiles.')
    }
    const target = await this.db.user.findFirst({
      where: { id, companyId: actor.companyId, role: { notIn: Array.from(PARTNER_ROLES) } },
      include: { employeeProfile: true },
    })
    if (!target) throw new NotFoundException('Employee not found.')
    if (PRIVILEGED_ROLES.has(target.role) && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can modify privileged accounts.')
    }
    if (input.reportingManagerId) {
      if (input.reportingManagerId === id) throw new BadRequestException('An employee cannot report to themselves.')
      await this.ensureManager(actor.companyId, input.reportingManagerId)
    }
    const validDealers = input.dealerIds ? await this.validateDealers(actor.companyId, input.dealerIds) : undefined
    const targetPaise = input.monthlyTargetPaise !== undefined ? BigInt(input.monthlyTargetPaise) : undefined
    const yearMonth = this.currentYearMonth()

    try {
      await this.db.$transaction(async (tx) => {
        if (input.reportingManagerId) {
          await this.assertReportingHierarchy(tx, actor.companyId, id, input.reportingManagerId)
        }
        await tx.user.update({
          where: { id },
          data: {
            ...(input.name !== undefined ? { name: input.name.trim() } : {}),
            ...(input.employeeId !== undefined ? { employeeId: input.employeeId.trim() } : {}),
            ...(input.mobile !== undefined ? { mobile: input.mobile.trim() || null } : {}),
            ...(input.designation !== undefined ? { designation: input.designation.trim() || null } : {}),
            ...(input.department !== undefined ? { department: input.department.trim() || null } : {}),
            ...(input.branch !== undefined ? { branch: input.branch.trim() || null } : {}),
            ...(input.territory !== undefined ? { territory: input.territory.trim() || null } : {}),
            ...(input.reportingManagerId !== undefined
              ? { reportingManager: input.reportingManagerId ? { connect: { id: input.reportingManagerId } } : { disconnect: true } }
              : {}),
            ...(input.active !== undefined
              ? { active: input.active, deactivatedAt: input.active ? null : new Date() }
              : {}),
            updatedBy: { connect: { id: actor.id } },
          },
        })
        await tx.employeeProfile.upsert({
          where: { userId: id },
          create: {
            companyId: actor.companyId,
            userId: id,
            employeeCode: input.employeeId?.trim() || target.employeeId || `EMP-${randomUUID().slice(0, 6).toUpperCase()}`,
            joiningDate: input.joiningDate ? new Date(input.joiningDate) : null,
            monthlyTargetPaise: targetPaise ?? 0n,
            status: input.active === false ? 'inactive' : 'active',
          },
          update: {
            ...(input.employeeId !== undefined ? { employeeCode: input.employeeId.trim() } : {}),
            ...(input.joiningDate !== undefined ? { joiningDate: input.joiningDate ? new Date(input.joiningDate) : null } : {}),
            ...(targetPaise !== undefined ? { monthlyTargetPaise: targetPaise } : {}),
            ...(input.active !== undefined ? { status: input.active ? 'active' : 'inactive' } : {}),
          },
        })
        if (targetPaise !== undefined) {
          await tx.employeeMonthlyTarget.upsert({
            where: { companyId_userId_yearMonth: { companyId: actor.companyId, userId: id, yearMonth } },
            create: { companyId: actor.companyId, userId: id, yearMonth, targetPaise, updatedById: actor.id },
            update: { targetPaise, updatedById: actor.id },
          })
        }
        if (validDealers !== undefined) {
          await this.syncDealerAssignments(tx, actor, id, validDealers, false)
        }
        if (input.territoryIds !== undefined) {
          await tx.userTerritoryAssignment.deleteMany({ where: { companyId: actor.companyId, userId: id } })
          if (input.territoryIds.length) {
            await tx.userTerritoryAssignment.createMany({
              data: input.territoryIds.map((t) => ({ companyId: actor.companyId, userId: id, territoryId: t.trim() })).filter((t) => t.territoryId),
              skipDuplicates: true,
            })
          }
        }
        if (input.active === false) {
          await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
          await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
        }
        await this.audit(tx, actor, request, 'EMPLOYEE_UPDATED', id, { name: input.name ?? target.name })
      })
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Employee code already exists.')
      }
      throw error
    }
    return this.get(actor, id, yearMonth)
  }

  async setTarget(actor: AuthenticatedUser, id: string, input: UpdateEmployeeTargetDto, request: Request) {
    if (!['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER'].includes(actor.role)) {
      throw new ForbiddenException('You are not authorized to set monthly sales targets.')
    }
    const scope = await this.scopeWhere(actor)
    const target = await this.db.user.findFirst({ where: { AND: [scope, { id }] }, select: { id: true, employeeId: true, active: true } })
    if (!target) throw new NotFoundException('Employee not found or outside your authorization scope.')
    const yearMonth = this.currentYearMonth(input.yearMonth)
    const monthlyTargetPaise = BigInt(input.monthlyTargetPaise)

    await this.db.$transaction(async (tx) => {
      await tx.employeeProfile.upsert({
        where: { userId: id },
        create: {
          companyId: actor.companyId,
          userId: id,
          employeeCode: target.employeeId ?? `EMP-${randomUUID().slice(0, 6).toUpperCase()}`,
          monthlyTargetPaise,
        },
        update: { monthlyTargetPaise },
      })
      await tx.employeeMonthlyTarget.upsert({
        where: { companyId_userId_yearMonth: { companyId: actor.companyId, userId: id, yearMonth } },
        create: { companyId: actor.companyId, userId: id, yearMonth, targetPaise: monthlyTargetPaise, updatedById: actor.id },
        update: { targetPaise: monthlyTargetPaise, updatedById: actor.id },
      })
      await this.audit(tx, actor, request, 'EMPLOYEE_TARGET_UPDATED', id, {
        yearMonth,
        monthlyTargetPaise: monthlyTargetPaise.toString(),
      })
    })
    return this.get(actor, id, yearMonth)
  }

  async assignDealers(actor: AuthenticatedUser, id: string, input: AssignEmployeeDealersDto, request: Request) {
    if (!['SUPER_ADMIN', 'ADMIN', 'SALES_MANAGER'].includes(actor.role)) {
      throw new ForbiddenException('You are not authorized to manage dealer assignments.')
    }
    const scope = await this.scopeWhere(actor)
    const target = await this.db.user.findFirst({ where: { AND: [scope, { id }] }, select: { id: true, reportingManagerId: true } })
    if (!target) throw new NotFoundException('Employee not found or outside your authorization scope.')
    const validDealers = await this.validateDealers(actor.companyId, input.dealerIds)

    await this.db.$transaction(async (tx) => {
      await this.syncDealerAssignments(tx, actor, id, validDealers, Boolean(input.makePrimaryOwner), target.reportingManagerId)
      await this.audit(tx, actor, request, 'EMPLOYEE_DEALERS_ASSIGNED', id, {
        dealerCount: validDealers.length,
      })
    })
    return this.get(actor, id)
  }

  async setStatus(actor: AuthenticatedUser, id: string, active: boolean, request: Request) {
    if (!['SUPER_ADMIN', 'ADMIN'].includes(actor.role)) {
      throw new ForbiddenException('Only administrators can activate or deactivate employees.')
    }
    if (!active && id === actor.id) throw new BadRequestException('You cannot deactivate your own account.')
    const target = await this.db.user.findFirst({
      where: { id, companyId: actor.companyId, role: { notIn: Array.from(PARTNER_ROLES) } },
    })
    if (!target) throw new NotFoundException('Employee not found.')
    if (PRIVILEGED_ROLES.has(target.role) && actor.role !== 'SUPER_ADMIN') {
      throw new ForbiddenException('Only Super Admin can manage privileged accounts.')
    }
    if (!active && target.role === 'SUPER_ADMIN') {
      const others = await this.db.user.count({
        where: { companyId: actor.companyId, role: 'SUPER_ADMIN', active: true, deactivatedAt: null, id: { not: id } },
      })
      if (others < 1) throw new BadRequestException('The last active Super Admin cannot be deactivated.')
    }

    await this.db.$transaction(async (tx) => {
      await tx.user.update({
        where: { id },
        data: {
          active,
          deactivatedAt: active ? null : new Date(),
          ...(active ? { lockedUntil: null, failedLoginAttempts: 0 } : {}),
          updatedBy: { connect: { id: actor.id } },
        },
      })
      await tx.employeeProfile.updateMany({
        where: { companyId: actor.companyId, userId: id },
        data: { status: active ? 'active' : 'inactive' },
      })
      if (!active) {
        await tx.session.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
        await tx.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } })
      }
      await this.audit(tx, actor, request, active ? 'EMPLOYEE_ACTIVATED' : 'EMPLOYEE_DEACTIVATED', id, { active })
    })
    return this.get(actor, id)
  }

  private async syncDealerAssignments(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    employeeId: string,
    validDealerIds: string[],
    makePrimaryOwner: boolean,
    fallbackOwnerId?: string | null,
  ) {
    await tx.userCustomerAssignment.deleteMany({ where: { companyId: actor.companyId, userId: employeeId } })
    if (validDealerIds.length) {
      await tx.userCustomerAssignment.createMany({
        data: validDealerIds.map((partyId) => ({ companyId: actor.companyId, userId: employeeId, partyId })),
        skipDuplicates: true,
      })
      if (makePrimaryOwner) {
        await tx.party.updateMany({
          where: { companyId: actor.companyId, id: { in: validDealerIds } },
          data: { assignedTo: employeeId, version: { increment: 1 } },
        })
      }
    }
    const removedOwned = await tx.party.findMany({
      where: {
        companyId: actor.companyId,
        assignedTo: employeeId,
        ...(validDealerIds.length ? { id: { notIn: validDealerIds } } : {}),
      },
      select: { id: true },
    })
    if (removedOwned.length) {
      const replacementOwner = fallbackOwnerId && fallbackOwnerId !== employeeId ? fallbackOwnerId : actor.id
      await tx.party.updateMany({
        where: { companyId: actor.companyId, id: { in: removedOwned.map((p) => p.id) } },
        data: { assignedTo: replacementOwner, version: { increment: 1 } },
      })
    }
  }

  private async validateDealers(companyId: string, dealerIds: string[]): Promise<string[]> {
    const unique = [...new Set(dealerIds)]
    if (!unique.length) return []
    const found = await this.db.party.findMany({
      where: { companyId, id: { in: unique } },
      select: { id: true },
    })
    if (found.length !== unique.length) {
      throw new BadRequestException('One or more selected dealers do not belong to your company.')
    }
    return unique
  }

  private async ensureManager(companyId: string, id: string) {
    const manager = await this.db.user.findFirst({
      where: { id, companyId, active: true, deactivatedAt: null },
      select: { id: true },
    })
    if (!manager) throw new BadRequestException('Reporting manager must be an active user in the same company.')
  }

  private async assertReportingHierarchy(tx: Prisma.TransactionClient, companyId: string, userId: string, managerId: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`reporting:${companyId}`}, 0))`
    const seen = new Set<string>()
    let current: string | null = managerId
    while (current) {
      if (current === userId) throw new BadRequestException('Reporting hierarchy cannot form a cycle.')
      if (seen.has(current)) throw new BadRequestException('Reporting hierarchy already contains a cycle.')
      seen.add(current)
      const parent: { reportingManagerId: string | null } | null = await tx.user.findFirst({
        where: { id: current, companyId },
        select: { reportingManagerId: true },
      })
      current = parent?.reportingManagerId ?? null
    }
  }

  private async generateEmployeeCode(companyId: string): Promise<string> {
    const count = await this.db.user.count({ where: { companyId } })
    for (let i = 1; i <= 50; i += 1) {
      const candidate = `MSR-EMP-${String(count + i).padStart(3, '0')}`
      const exists = await this.db.user.findFirst({ where: { companyId, employeeId: candidate }, select: { id: true } })
      if (!exists) return candidate
    }
    return `MSR-EMP-${randomUUID().slice(0, 6).toUpperCase()}`
  }

  private serializeEmployee(
    user: Prisma.UserGetPayload<{ select: typeof EMPLOYEE_SELECT }>,
    metrics: {
      monthlyTargetPaise: string
      approvedSalesPaise: string
      pendingSalesPaise: string
      approvedCollectionsPaise: string
      pendingCollectionsPaise: string
      dealerOutstandingPaise: string
      assignedDealerCount: number
      pendingSubmissionsCount: number
      achievementPercent: number
      yearMonth: string
    },
  ) {
    return {
      id: user.id,
      companyId: user.companyId,
      employeeId: user.employeeId ?? user.employeeProfile?.employeeCode ?? null,
      email: user.email,
      mobile: user.mobile,
      name: user.name,
      role: user.role,
      designation: user.designation,
      department: user.department,
      branch: user.branch,
      territory: user.territory,
      reportingManagerId: user.reportingManagerId,
      reportingManager: user.reportingManager,
      joiningDate: user.employeeProfile?.joiningDate ? user.employeeProfile.joiningDate.toISOString().slice(0, 10) : null,
      active: user.active && !user.deactivatedAt,
      status: user.active && !user.deactivatedAt ? 'Active' : 'Inactive',
      assignedDealerIds: user.customerAssignments.map((a) => a.partyId),
      assignedTerritories: user.territoryAssignments.map((a) => a.territoryId),
      metrics,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    }
  }

  private async audit(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    request: Request,
    action: string,
    entityId: string,
    newValues: Prisma.InputJsonObject,
  ) {
    await tx.auditLog.create({
      data: {
        companyId: actor.companyId,
        actorId: actor.id,
        action,
        module: 'employees',
        entityType: 'Employee',
        entityId,
        requestId: (request as Request & { requestId?: string }).requestId ?? randomUUID(),
        ipAddress: request.ip,
        userAgent: request.get('user-agent'),
        newValues,
      },
    })
  }
}

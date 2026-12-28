import { Injectable } from '@nestjs/common'
import { ApprovalStatus, InvoiceStatus, PaymentStatus, Prisma, ReturnStatus, Role } from '@prisma/client'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { DashboardQueryDto } from './dashboard.dto'

const COMPANY_WIDE_ROLES = new Set<Role>([
  'SUPER_ADMIN',
  'ADMIN',
  'GENERAL_MANAGER',
  'ACCOUNTANT',
  'CA',
  'PURCHASE_MANAGER',
  'STOCK_MANAGER',
  'PRODUCTION_MANAGER',
])
const PARTNER_ROLES = new Set<Role>(['SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER'])

@Injectable()
export class DashboardService {
  constructor(private readonly db: PrismaService) {}

  async summary(actor: AuthenticatedUser, query: DashboardQueryDto) {
    const now = new Date()
    const { from, to } = this.resolveDateRange(query, now)
    const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0, 0))
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0))
    const fyStartYear = now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1
    const yearStart = new Date(Date.UTC(fyStartYear, 3, 1, 0, 0, 0, 0))

    // Resolve strict server-side authorization scope
    const roleDealerIds = await this.scopedDealerIds(actor)
    const partyWhere: Prisma.PartyWhereInput = {
      companyId: actor.companyId,
      ...(roleDealerIds ? { id: { in: roleDealerIds } } : {}),
      ...(query.state && query.state !== 'All States' ? { state: { equals: query.state, mode: 'insensitive' } } : {}),
      ...(query.district && query.district !== 'All Districts' ? { district: { equals: query.district, mode: 'insensitive' } } : {}),
      ...(query.employeeId && query.employeeId !== 'ALL' ? { assignedTo: query.employeeId } : {}),
      ...(query.dealerId && query.dealerId !== 'ALL' ? { id: query.dealerId } : {}),
    }

    const [scopedParties, allRoleParties] = await Promise.all([
      this.db.party.findMany({
        where: partyWhere,
        select: { id: true, businessName: true, dealerCode: true, state: true, district: true, assignedTo: true, active: true },
      }),
      this.db.party.findMany({
        where: { companyId: actor.companyId, ...(roleDealerIds ? { id: { in: roleDealerIds } } : {}) },
        select: { id: true, businessName: true, state: true, district: true },
        orderBy: { businessName: 'asc' },
      }),
    ])
    const filteredDealerIds = scopedParties.map((p) => p.id)
    const partyById = new Map(scopedParties.map((p) => [p.id, p]))
    const dealerIdsOrEmpty = filteredDealerIds.length ? filteredDealerIds : ['__none__']
    const dealerFilter = { in: dealerIdsOrEmpty }

    const warehouseFilter = query.warehouseId && query.warehouseId !== 'ALL' ? { warehouseId: query.warehouseId } : {}
    const productItemFilter = query.productId && query.productId !== 'ALL'
      ? { items: { some: { sku: { productId: query.productId } } } }
      : {}

    const [
      approvedInvoices,
      pendingInvoicesCount,
      approvedPayments,
      pendingPaymentsCount,
      approvedReturns,
      pendingReturnsCount,
      ledgerEntries,
      stockBalances,
      pendingApprovals,
      scopedEmployees,
      warehouses,
      products,
    ] = await Promise.all([
      this.db.invoice.findMany({
        where: {
          companyId: actor.companyId,
          status: InvoiceStatus.APPROVED,
          dealerId: dealerFilter,
          ...warehouseFilter,
          ...productItemFilter,
        },
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true, state: true } },
          items: {
            include: {
              sku: { select: { id: true, code: true, productId: true, product: { select: { id: true, name: true } } } },
            },
          },
          allocations: { where: { payment: { status: PaymentStatus.APPROVED } }, select: { amountPaise: true } },
        },
        orderBy: { approvedAt: 'desc' },
      }),
      this.db.invoice.count({
        where: {
          companyId: actor.companyId,
          dealerId: dealerFilter,
          status: { in: [InvoiceStatus.PENDING_APPROVAL, InvoiceStatus.PENDING_DISCOUNT_APPROVAL] },
        },
      }),
      this.db.payment.findMany({
        where: {
          companyId: actor.companyId,
          status: PaymentStatus.APPROVED,
          dealerId: dealerFilter,
        },
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true, state: true } } },
        orderBy: { collectedAt: 'desc' },
      }),
      this.db.payment.count({
        where: {
          companyId: actor.companyId,
          dealerId: dealerFilter,
          status: { in: [PaymentStatus.PENDING_APPROVAL, PaymentStatus.AWAITING_CLEARANCE] },
        },
      }),
      this.db.salesReturn.findMany({
        where: {
          companyId: actor.companyId,
          status: ReturnStatus.APPROVED,
          dealerId: dealerFilter,
        },
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true } } },
        orderBy: { approvedAt: 'desc' },
      }),
      this.db.salesReturn.count({
        where: {
          companyId: actor.companyId,
          dealerId: dealerFilter,
          status: ReturnStatus.PENDING_APPROVAL,
        },
      }),
      this.db.customerLedgerEntry.findMany({
        where: { companyId: actor.companyId, dealerId: dealerFilter },
        select: { dealerId: true, debitPaise: true, creditPaise: true },
      }),
      this.db.stockBalance.findMany({
        where: {
          companyId: actor.companyId,
          ...(query.warehouseId && query.warehouseId !== 'ALL' ? { warehouseId: query.warehouseId } : {}),
          ...(query.productId && query.productId !== 'ALL' ? { sku: { productId: query.productId } } : {}),
        },
        include: {
          sku: { select: { id: true, code: true, reorderLevel: true, mrpPaise: true, purchasePricePaise: true, product: { select: { id: true, name: true, kind: true } } } },
          warehouse: { select: { id: true, code: true, name: true } },
        },
      }),
      this.db.approvalRequest.findMany({
        where: { companyId: actor.companyId, status: ApprovalStatus.PENDING },
        orderBy: { requestedAt: 'desc' },
        take: 25,
      }),
      this.scopedEmployees(actor),
      this.db.warehouse.findMany({ where: { companyId: actor.companyId, active: true }, select: { id: true, name: true, code: true }, orderBy: { name: 'asc' } }),
      this.db.product.findMany({ where: { companyId: actor.companyId, active: true }, select: { id: true, name: true, code: true }, orderBy: { name: 'asc' } }),
    ])

    let dailySalesPaise = 0n
    let monthlySalesPaise = 0n
    let yearlySalesPaise = 0n
    let totalBilledPaise = 0n
    let discountsGivenPaise = 0n
    let overdueBalancePaise = 0n

    const productAgg = new Map<string, { productId: string; productName: string; quantity: Prisma.Decimal; revenuePaise: bigint }>()
    const stateSales = new Map<string, bigint>()
    const employeeSales = new Map<string, bigint>()
    const dailyTrend = new Map<string, { date: string; salesPaise: bigint; collectionsPaise: bigint; returnsPaise: bigint }>()
    const invoiceProductFilter = query.productId && query.productId !== 'ALL' ? query.productId : null

    for (const inv of approvedInvoices) {
      const refDate = inv.approvedAt ?? inv.createdAt
      const allocated = inv.allocations.reduce((s, a) => s + a.amountPaise, 0n)
      const unpaid = inv.totalPaise > allocated ? inv.totalPaise - allocated : 0n
      if (inv.dueDate && inv.dueDate < todayStart && unpaid > 0n) {
        overdueBalancePaise += unpaid
      }
      if (refDate >= todayStart) dailySalesPaise += inv.totalPaise
      if (refDate >= monthStart) {
        monthlySalesPaise += inv.totalPaise
        employeeSales.set(inv.createdById, (employeeSales.get(inv.createdById) ?? 0n) + inv.totalPaise)
      }
      if (refDate >= yearStart) yearlySalesPaise += inv.totalPaise

      const inRange = (!from || refDate >= from) && (!to || refDate <= to)
      if (!inRange) continue

      totalBilledPaise += inv.totalPaise
      discountsGivenPaise += inv.discountPaise

      const stateName = inv.dealer.state?.trim() || 'Unspecified'
      stateSales.set(stateName, (stateSales.get(stateName) ?? 0n) + inv.totalPaise)

      const dayKey = refDate.toISOString().slice(0, 10)
      const bucket = dailyTrend.get(dayKey) ?? { date: dayKey, salesPaise: 0n, collectionsPaise: 0n, returnsPaise: 0n }
      bucket.salesPaise += inv.totalPaise
      dailyTrend.set(dayKey, bucket)

      for (const item of inv.items) {
        if (invoiceProductFilter && item.sku.productId !== invoiceProductFilter) continue
        const pKey = item.sku.product.id
        const pEntry = productAgg.get(pKey) ?? {
          productId: pKey,
          productName: item.sku.product.name,
          quantity: new Prisma.Decimal(0),
          revenuePaise: 0n,
        }
        pEntry.quantity = pEntry.quantity.plus(item.quantity)
        pEntry.revenuePaise += item.totalPaise
        productAgg.set(pKey, pEntry)
      }
    }

    let approvedCollectionsPaise = 0n
    const stateCollections = new Map<string, bigint>()
    const employeeCollections = new Map<string, bigint>()
    for (const pay of approvedPayments) {
      if (pay.collectedAt >= monthStart) {
        employeeCollections.set(pay.createdById, (employeeCollections.get(pay.createdById) ?? 0n) + pay.amountPaise)
      }
      const inRange = (!from || pay.collectedAt >= from) && (!to || pay.collectedAt <= to)
      if (!inRange) continue
      approvedCollectionsPaise += pay.amountPaise
      const stateName = pay.dealer.state?.trim() || 'Unspecified'
      stateCollections.set(stateName, (stateCollections.get(stateName) ?? 0n) + pay.amountPaise)

      const dayKey = pay.collectedAt.toISOString().slice(0, 10)
      const bucket = dailyTrend.get(dayKey) ?? { date: dayKey, salesPaise: 0n, collectionsPaise: 0n, returnsPaise: 0n }
      bucket.collectionsPaise += pay.amountPaise
      dailyTrend.set(dayKey, bucket)
    }

    let salesReturnsPaise = 0n
    for (const ret of approvedReturns) {
      const refDate = ret.approvedAt ?? ret.createdAt
      const inRange = (!from || refDate >= from) && (!to || refDate <= to)
      if (!inRange) continue
      salesReturnsPaise += ret.totalPaise
      const dayKey = refDate.toISOString().slice(0, 10)
      const bucket = dailyTrend.get(dayKey) ?? { date: dayKey, salesPaise: 0n, collectionsPaise: 0n, returnsPaise: 0n }
      bucket.returnsPaise += ret.totalPaise
      dailyTrend.set(dayKey, bucket)
    }

    const balanceByDealer = new Map<string, bigint>()
    for (const entry of ledgerEntries) {
      balanceByDealer.set(entry.dealerId, (balanceByDealer.get(entry.dealerId) ?? 0n) + entry.debitPaise - entry.creditPaise)
    }
    let outstandingBalancePaise = 0n
    const stateOutstanding = new Map<string, bigint>()
    const stateDealerCounts = new Map<string, number>()
    for (const party of scopedParties) {
      const bal = balanceByDealer.get(party.id) ?? 0n
      if (bal > 0n) outstandingBalancePaise += bal
      const st = party.state?.trim() || 'Unspecified'
      stateOutstanding.set(st, (stateOutstanding.get(st) ?? 0n) + bal)
      stateDealerCounts.set(st, (stateDealerCounts.get(st) ?? 0) + 1)
    }

    let availableQuantity = new Prisma.Decimal(0)
    let quarantinedQuantity = new Prisma.Decimal(0)
    let damagedQuantity = new Prisma.Decimal(0)
    let expiredQuantity = new Prisma.Decimal(0)
    let inventoryValuePaise = 0n
    let lowStockCount = 0
    let nearExpiryCount = 0
    const expiryCutoff = new Date(todayStart)
    expiryCutoff.setUTCDate(expiryCutoff.getUTCDate() + 60)

    for (const sb of stockBalances) {
      availableQuantity = availableQuantity.plus(sb.quantity)
      quarantinedQuantity = quarantinedQuantity.plus(sb.quarantinedQuantity)
      damagedQuantity = damagedQuantity.plus(sb.damagedQuantity)
      expiredQuantity = expiredQuantity.plus(sb.expiredQuantity)
      const unitCost = sb.sku.purchasePricePaise ?? sb.sku.mrpPaise ?? 0n
      const lineVal = new Prisma.Decimal(unitCost.toString()).mul(sb.quantity).toDecimalPlaces(0, Prisma.Decimal.ROUND_HALF_UP)
      inventoryValuePaise += BigInt(lineVal.toFixed(0))
      const threshold = sb.reorderLevel.gt(0) ? sb.reorderLevel : sb.sku.reorderLevel
      if (threshold.gt(0) && sb.quantity.lte(threshold)) lowStockCount += 1
      if (sb.expiryDate && sb.expiryDate <= expiryCutoff && sb.quantity.gt(0)) nearExpiryCount += 1
    }

    const stateNames = new Set<string>([
      ...stateDealerCounts.keys(),
      ...stateSales.keys(),
      ...stateCollections.keys(),
      ...stateOutstanding.keys(),
    ])
    const statePerformance = [...stateNames].map((state) => ({
      state,
      dealerCount: stateDealerCounts.get(state) ?? 0,
      salesPaise: (stateSales.get(state) ?? 0n).toString(),
      collectionsPaise: (stateCollections.get(state) ?? 0n).toString(),
      outstandingPaise: (stateOutstanding.get(state) ?? 0n).toString(),
    })).sort((a, b) => Number(BigInt(b.salesPaise) - BigInt(a.salesPaise)))

    const yearMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`
    const targetRows = scopedEmployees.length
      ? await this.db.employeeMonthlyTarget.findMany({
          where: { companyId: actor.companyId, userId: { in: scopedEmployees.map((e) => e.id) }, yearMonth },
        })
      : []
    const targetMap = new Map(targetRows.map((t) => [t.userId, t.targetPaise]))

    let aggregateTargetPaise = 0n
    let aggregateAchievedPaise = 0n
    const employeePerformance = scopedEmployees.map((emp) => {
      const target = targetMap.get(emp.id) ?? emp.employeeProfile?.monthlyTargetPaise ?? 0n
      const achieved = employeeSales.get(emp.id) ?? 0n
      const collections = employeeCollections.get(emp.id) ?? 0n
      aggregateTargetPaise += target
      aggregateAchievedPaise += achieved
      return {
        employeeId: emp.id,
        employeeCode: emp.employeeId ?? emp.employeeProfile?.employeeCode ?? '',
        name: emp.name,
        territory: emp.territory ?? '',
        targetPaise: target.toString(),
        achievedPaise: achieved.toString(),
        collectionsPaise: collections.toString(),
        achievementPercent: target > 0n ? Number((Number(achieved) / Number(target) * 100).toFixed(1)) : 0,
      }
    })

    const recentTransactions = [
      ...approvedInvoices.slice(0, 10).map((inv) => ({
        id: inv.id,
        number: inv.invoiceNumber,
        date: (inv.approvedAt ?? inv.createdAt).toISOString(),
        dealerName: inv.dealer.businessName,
        type: 'INVOICE' as const,
        amountPaise: inv.totalPaise.toString(),
        status: inv.status,
      })),
      ...approvedPayments.slice(0, 10).map((pay) => ({
        id: pay.id,
        number: pay.receiptNumber,
        date: pay.collectedAt.toISOString(),
        dealerName: pay.dealer.businessName,
        type: 'PAYMENT' as const,
        amountPaise: pay.amountPaise.toString(),
        status: pay.status,
      })),
      ...approvedReturns.slice(0, 5).map((ret) => ({
        id: ret.id,
        number: ret.creditNoteNumber,
        date: (ret.approvedAt ?? ret.createdAt).toISOString(),
        dealerName: ret.dealer.businessName,
        type: 'RETURN' as const,
        amountPaise: ret.totalPaise.toString(),
        status: ret.status,
      })),
    ]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 15)

    const statesList = [...new Set(allRoleParties.map((p) => p.state).filter((s): s is string => Boolean(s && s.trim())))].sort()
    const districtsList = [...new Set(allRoleParties.map((p) => p.district).filter((d): d is string => Boolean(d && d.trim())))].sort()

    return {
      scope: {
        role: actor.role,
        dealerCount: scopedParties.length,
        employeeCount: scopedEmployees.length,
        fromDate: from?.toISOString() ?? null,
        toDate: to?.toISOString() ?? null,
      },
      kpis: {
        dailySalesPaise: dailySalesPaise.toString(),
        monthlySalesPaise: monthlySalesPaise.toString(),
        yearlySalesPaise: yearlySalesPaise.toString(),
        totalBilledPaise: totalBilledPaise.toString(),
        approvedCollectionsPaise: approvedCollectionsPaise.toString(),
        outstandingBalancePaise: outstandingBalancePaise.toString(),
        overdueBalancePaise: overdueBalancePaise.toString(),
        salesReturnsPaise: salesReturnsPaise.toString(),
        discountsGivenPaise: discountsGivenPaise.toString(),
        totalDealers: scopedParties.filter((p) => p.active).length,
        totalEmployees: scopedEmployees.length,
        inventoryQuantity: availableQuantity.toString(),
        quarantinedQuantity: quarantinedQuantity.toString(),
        damagedQuantity: damagedQuantity.toString(),
        expiredQuantity: expiredQuantity.toString(),
        inventoryValuePaise: inventoryValuePaise.toString(),
        lowStockCount,
        nearExpiryCount,
        pendingApprovalsCount: pendingInvoicesCount + pendingPaymentsCount + pendingReturnsCount,
        pendingInvoicesCount,
        pendingPaymentsCount,
        pendingReturnsCount,
      },
      targetAchievement: {
        yearMonth,
        targetPaise: aggregateTargetPaise.toString(),
        achievedPaise: aggregateAchievedPaise.toString(),
        achievementPercent: aggregateTargetPaise > 0n
          ? Number((Number(aggregateAchievedPaise) / Number(aggregateTargetPaise) * 100).toFixed(1))
          : 0,
      },
      revenueTrend: [...dailyTrend.values()]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((row) => ({
          date: row.date,
          salesPaise: row.salesPaise.toString(),
          collectionsPaise: row.collectionsPaise.toString(),
          returnsPaise: row.returnsPaise.toString(),
        })),
      productPerformance: [...productAgg.values()]
        .sort((a, b) => Number(b.revenuePaise - a.revenuePaise))
        .map((row) => ({
          productId: row.productId,
          productName: row.productName,
          quantity: row.quantity.toString(),
          revenuePaise: row.revenuePaise.toString(),
        })),
      statePerformance,
      employeePerformance,
      pendingApprovals: PARTNER_ROLES.has(actor.role as Role) ? [] : pendingApprovals.map((a) => ({
        id: a.id,
        entityType: a.entityType,
        entityId: a.entityId,
        stage: a.stage,
        requestedAt: a.requestedAt,
      })),
      recentTransactions,
      filterOptions: {
        states: statesList,
        districts: districtsList,
        employees: scopedEmployees.map((e) => ({ id: e.id, name: e.name })),
        dealers: allRoleParties.map((p) => ({ id: p.id, name: p.businessName })),
        products: products.map((p) => ({ id: p.id, name: p.name })),
        warehouses: warehouses.map((w) => ({ id: w.id, name: `${w.code} · ${w.name}` })),
      },
    }
  }

  private async scopedEmployees(actor: AuthenticatedUser) {
    if (PARTNER_ROLES.has(actor.role as Role)) return []
    const where: Prisma.UserWhereInput = {
      companyId: actor.companyId,
      active: true,
      role: { notIn: Array.from(PARTNER_ROLES) },
      ...(COMPANY_WIDE_ROLES.has(actor.role as Role)
        ? {}
        : actor.role === 'SALES_MANAGER'
          ? { OR: [{ id: actor.id }, { reportingManagerId: actor.id }] }
          : { id: actor.id }),
    }
    return this.db.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        employeeId: true,
        territory: true,
        employeeProfile: { select: { employeeCode: true, monthlyTargetPaise: true } },
      },
      orderBy: { name: 'asc' },
    })
  }

  private async scopedDealerIds(actor: AuthenticatedUser): Promise<string[] | null> {
    if (COMPANY_WIDE_ROLES.has(actor.role as Role)) return null
    const teamIds = actor.role === 'SALES_MANAGER'
      ? (await this.db.user.findMany({
          where: { companyId: actor.companyId, reportingManagerId: actor.id, active: true },
          select: { id: true },
        })).map((u) => u.id)
      : []
    const assigned = await this.db.userCustomerAssignment.findMany({
      where: { companyId: actor.companyId, userId: actor.id },
      select: { partyId: true },
    })
    const assignedIds = assigned.map((a) => a.partyId)
    const parties = await this.db.party.findMany({
      where: {
        companyId: actor.companyId,
        OR: [
          ...(assignedIds.length ? [{ id: { in: assignedIds } }] : []),
          { assignedTo: { in: [actor.id, ...teamIds] } },
        ],
      },
      select: { id: true },
    })
    return parties.map((p) => p.id)
  }

  private resolveDateRange(query: DashboardQueryDto, now: Date): { from?: Date; to?: Date } {
    const startOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0))
    const endOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999))
    switch (query.datePreset ?? 'this_month') {
      case 'today':
        return { from: startOfDay(now), to: endOfDay(now) }
      case 'yesterday': {
        const y = new Date(now)
        y.setUTCDate(y.getUTCDate() - 1)
        return { from: startOfDay(y), to: endOfDay(y) }
      }
      case 'this_week': {
        const start = startOfDay(now)
        const diff = (start.getUTCDay() + 6) % 7
        start.setUTCDate(start.getUTCDate() - diff)
        return { from: start, to: endOfDay(now) }
      }
      case 'this_month':
        return { from: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0)), to: endOfDay(now) }
      case 'this_quarter': {
        const qMonth = Math.floor(now.getUTCMonth() / 3) * 3
        return { from: new Date(Date.UTC(now.getUTCFullYear(), qMonth, 1, 0, 0, 0, 0)), to: endOfDay(now) }
      }
      case 'financial_year': {
        const fyYear = query.financialYear?.match(/(\d{4})/)?.[1]
          ? Number(query.financialYear.match(/(\d{4})/)![1])
          : (now.getUTCMonth() >= 3 ? now.getUTCFullYear() : now.getUTCFullYear() - 1)
        return {
          from: new Date(Date.UTC(fyYear, 3, 1, 0, 0, 0, 0)),
          to: new Date(Date.UTC(fyYear + 1, 2, 31, 23, 59, 59, 999)),
        }
      }
      case 'custom':
        return {
          from: query.fromDate ? new Date(`${query.fromDate.slice(0, 10)}T00:00:00.000Z`) : undefined,
          to: query.toDate ? new Date(`${query.toDate.slice(0, 10)}T23:59:59.999Z`) : undefined,
        }
      default:
        return {}
    }
  }
}

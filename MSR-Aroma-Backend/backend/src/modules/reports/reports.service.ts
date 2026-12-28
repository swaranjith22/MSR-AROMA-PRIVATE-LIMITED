import { ForbiddenException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common'
import { InvoiceStatus, PaymentStatus, Prisma, ReturnStatus, Role } from '@prisma/client'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { provisionErpCompletionPermissions } from '../permissions/erp-completion-permissions'
import { ReportQueryDto } from './reports.dto'

const COMPANY_WIDE_ROLES = new Set<Role>([
  'SUPER_ADMIN', 'ADMIN', 'GENERAL_MANAGER', 'ACCOUNTANT', 'CA', 'STOCK_MANAGER',
])
const PARTNER_ROLES = new Set<Role>(['SUPER_STOCKIST', 'DISTRIBUTOR', 'RETAILER'])

export type ReportType =
  | 'sales'
  | 'payments'
  | 'outstanding'
  | 'aging'
  | 'ledger'
  | 'product-sales'
  | 'sku-sales'
  | 'dealer-performance'
  | 'employee-performance'
  | 'returns'
  | 'inventory'
  | 'stock-movements'
  | 'discounts'
  | 'gst-sales'

@Injectable()
export class ReportsService implements OnModuleInit {
  constructor(private readonly db: PrismaService) {}

  async onModuleInit() {
    try {
      await provisionErpCompletionPermissions(this.db)
    } catch {
      // ignore during pre-migration schema checks
    }
  }

  async generate(actor: AuthenticatedUser, type: string, query: ReportQueryDto) {
    if (PARTNER_ROLES.has(actor.role as Role)) {
      throw new ForbiddenException('Partner accounts cannot run internal company reports.')
    }
    const validTypes: ReportType[] = [
      'sales', 'payments', 'outstanding', 'aging', 'ledger',
      'product-sales', 'sku-sales', 'dealer-performance', 'employee-performance',
      'returns', 'inventory', 'stock-movements', 'discounts', 'gst-sales',
    ]
    if (!validTypes.includes(type as ReportType)) {
      throw new NotFoundException(`Unknown report type: ${type}`)
    }

    const from = query.fromDate ? new Date(`${query.fromDate.slice(0, 10)}T00:00:00.000Z`) : undefined
    const to = query.toDate ? new Date(`${query.toDate.slice(0, 10)}T23:59:59.999Z`) : undefined
    const scopedDealerIds = await this.scopedDealerIds(actor)
    const search = query.search?.trim().toLowerCase() ?? ''

    let rows: Record<string, unknown>[] = []
    let totals: Record<string, string | number> = {}
    let title = type

    const dealerFilter: Prisma.PartyWhereInput = {
      companyId: actor.companyId,
      ...(scopedDealerIds ? { id: { in: scopedDealerIds } } : {}),
      ...(query.dealerId ? { id: query.dealerId } : {}),
      ...(query.employeeId ? { assignedTo: query.employeeId } : {}),
    }
    const allowedDealers = await this.db.party.findMany({
      where: dealerFilter,
      select: { id: true, dealerCode: true, businessName: true, state: true, gstin: true, assignedTo: true, creditLimitPaise: true },
    })
    const allowedIds = allowedDealers.map((d) => d.id)
    const invDealerWhere = allowedIds.length ? { in: allowedIds } : { in: ['__none__'] }

    switch (type as ReportType) {
      case 'sales': {
        title = 'Approved Sales Report'
        const invoices = await this.db.invoice.findMany({
          where: {
            companyId: actor.companyId,
            status: InvoiceStatus.APPROVED,
            dealerId: invDealerWhere,
            ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
            ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: { dealer: { select: { dealerCode: true, businessName: true, state: true } } },
          orderBy: { approvedAt: 'desc' },
        })
        const filtered = invoices.filter((i) => !search || `${i.invoiceNumber} ${i.dealer.businessName}`.toLowerCase().includes(search))
        rows = filtered.map((i) => ({
          id: i.id,
          invoiceNumber: i.invoiceNumber,
          date: (i.approvedAt ?? i.createdAt).toISOString().slice(0, 10),
          dueDate: i.dueDate ? i.dueDate.toISOString().slice(0, 10) : '',
          dealerCode: i.dealer.dealerCode,
          dealerName: i.dealer.businessName,
          state: i.dealer.state ?? '',
          taxablePaise: i.taxablePaise.toString(),
          discountPaise: i.discountPaise.toString(),
          gstPaise: i.gstPaise.toString(),
          totalPaise: i.totalPaise.toString(),
        }))
        totals = {
          count: filtered.length,
          taxablePaise: filtered.reduce((s, r) => s + r.taxablePaise, 0n).toString(),
          discountPaise: filtered.reduce((s, r) => s + r.discountPaise, 0n).toString(),
          gstPaise: filtered.reduce((s, r) => s + r.gstPaise, 0n).toString(),
          totalPaise: filtered.reduce((s, r) => s + r.totalPaise, 0n).toString(),
        }
        break
      }

      case 'payments': {
        title = 'Payment Collections Report'
        const payments = await this.db.payment.findMany({
          where: {
            companyId: actor.companyId,
            dealerId: invDealerWhere,
            ...(from || to ? { collectedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: { dealer: { select: { dealerCode: true, businessName: true } } },
          orderBy: { collectedAt: 'desc' },
        })
        const filtered = payments.filter((p) => !search || `${p.receiptNumber} ${p.dealer.businessName} ${p.reference}`.toLowerCase().includes(search))
        rows = filtered.map((p) => ({
          id: p.id,
          receiptNumber: p.receiptNumber,
          collectedAt: p.collectedAt.toISOString().slice(0, 10),
          dealerCode: p.dealer.dealerCode,
          dealerName: p.dealer.businessName,
          method: p.method,
          reference: p.reference,
          status: p.status,
          amountPaise: p.amountPaise.toString(),
        }))
        const approvedSum = filtered.filter((p) => p.status === PaymentStatus.APPROVED).reduce((s, p) => s + p.amountPaise, 0n)
        const pendingSum = filtered.filter((p) => p.status === PaymentStatus.PENDING_APPROVAL || p.status === PaymentStatus.AWAITING_CLEARANCE).reduce((s, p) => s + p.amountPaise, 0n)
        totals = {
          count: filtered.length,
          approvedPaise: approvedSum.toString(),
          pendingPaise: pendingSum.toString(),
        }
        break
      }

      case 'outstanding':
      case 'aging': {
        title = type === 'aging' ? 'Receivable Aging Report' : 'Customer Outstanding Report'
        const todayStart = new Date()
        todayStart.setUTCHours(0, 0, 0, 0)
        const [entries, openInvoices] = await Promise.all([
          this.db.customerLedgerEntry.findMany({
            where: { companyId: actor.companyId, dealerId: invDealerWhere },
            select: { dealerId: true, debitPaise: true, creditPaise: true },
          }),
          this.db.invoice.findMany({
            where: { companyId: actor.companyId, dealerId: invDealerWhere, status: InvoiceStatus.APPROVED },
            select: {
              dealerId: true, dueDate: true, approvedAt: true, totalPaise: true,
              allocations: { where: { payment: { status: PaymentStatus.APPROVED } }, select: { amountPaise: true } },
            },
          }),
        ])
        const balances = new Map<string, bigint>()
        for (const e of entries) balances.set(e.dealerId, (balances.get(e.dealerId) ?? 0n) + e.debitPaise - e.creditPaise)
        const aging = new Map<string, { current: bigint; d30: bigint; d60: bigint; d90: bigint; d90p: bigint }>()
        for (const inv of openInvoices) {
          const paid = inv.allocations.reduce((s, a) => s + a.amountPaise, 0n)
          const unpaid = inv.totalPaise > paid ? inv.totalPaise - paid : 0n
          if (unpaid <= 0n) continue
          const b = aging.get(inv.dealerId) ?? { current: 0n, d30: 0n, d60: 0n, d90: 0n, d90p: 0n }
          const due = inv.dueDate ?? inv.approvedAt ?? todayStart
          const days = Math.floor((todayStart.getTime() - due.getTime()) / 86400000)
          if (days <= 0) b.current += unpaid
          else if (days <= 30) b.d30 += unpaid
          else if (days <= 60) b.d60 += unpaid
          else if (days <= 90) b.d90 += unpaid
          else b.d90p += unpaid
          aging.set(inv.dealerId, b)
        }
        const filteredDealers = allowedDealers.filter((d) => !search || `${d.dealerCode} ${d.businessName}`.toLowerCase().includes(search))
        let totalOut = 0n
        let totalOverdue = 0n
        rows = filteredDealers.map((d) => {
          const bal = balances.get(d.id) ?? 0n
          const b = aging.get(d.id) ?? { current: 0n, d30: 0n, d60: 0n, d90: 0n, d90p: 0n }
          const ov = b.d30 + b.d60 + b.d90 + b.d90p
          if (bal > 0n) totalOut += bal
          totalOverdue += ov
          return {
            dealerId: d.id,
            dealerCode: d.dealerCode,
            dealerName: d.businessName,
            state: d.state ?? '',
            creditLimitPaise: d.creditLimitPaise.toString(),
            currentPaise: b.current.toString(),
            bucket1To30Paise: b.d30.toString(),
            bucket31To60Paise: b.d60.toString(),
            bucket61To90Paise: b.d90.toString(),
            bucket90PlusPaise: b.d90p.toString(),
            overduePaise: ov.toString(),
            outstandingPaise: bal.toString(),
          }
        })
        totals = { count: rows.length, outstandingPaise: totalOut.toString(), overduePaise: totalOverdue.toString() }
        break
      }

      case 'ledger': {
        title = 'Customer Ledger Report'
        const entries = await this.db.customerLedgerEntry.findMany({
          where: {
            companyId: actor.companyId,
            dealerId: invDealerWhere,
            ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: { dealer: { select: { dealerCode: true, businessName: true } } },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        })
        const filtered = entries.filter((e) => !search || `${e.dealer.businessName} ${e.description} ${e.sourceType}`.toLowerCase().includes(search))
        let running = 0n
        let debits = 0n
        let credits = 0n
        rows = filtered.map((e) => {
          debits += e.debitPaise
          credits += e.creditPaise
          running += e.debitPaise - e.creditPaise
          return {
            id: e.id,
            date: e.createdAt.toISOString().slice(0, 10),
            dealerCode: e.dealer.dealerCode,
            dealerName: e.dealer.businessName,
            kind: e.kind,
            description: e.description,
            debitPaise: e.debitPaise.toString(),
            creditPaise: e.creditPaise.toString(),
            runningBalancePaise: running.toString(),
          }
        })
        totals = { count: rows.length, debitPaise: debits.toString(), creditPaise: credits.toString(), netPaise: (debits - credits).toString() }
        break
      }

      case 'product-sales':
      case 'sku-sales': {
        title = type === 'product-sales' ? 'Product Sales Summary' : 'SKU Sales Summary'
        const items = await this.db.invoiceItem.findMany({
          where: {
            companyId: actor.companyId,
            ...(query.productId ? { sku: { productId: query.productId } } : {}),
            invoice: {
              companyId: actor.companyId,
              status: InvoiceStatus.APPROVED,
              dealerId: invDealerWhere,
              ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
            },
          },
          include: { sku: { include: { product: { select: { id: true, code: true, name: true } } } } },
        })
        const map = new Map<string, { code: string; name: string; packSize?: string; qty: Prisma.Decimal; taxable: bigint; gst: bigint; total: bigint }>()
        for (const item of items) {
          const key = type === 'product-sales' ? item.sku.product.id : item.sku.id
          const cur = map.get(key) ?? {
            code: type === 'product-sales' ? item.sku.product.code : item.sku.code,
            name: item.sku.product.name,
            ...(type === 'sku-sales' ? { packSize: item.sku.packSize.toString() } : {}),
            qty: new Prisma.Decimal(0),
            taxable: 0n,
            gst: 0n,
            total: 0n,
          }
          cur.qty = cur.qty.plus(item.quantity)
          cur.taxable += item.taxablePaise
          cur.gst += item.gstPaise
          cur.total += item.totalPaise
          map.set(key, cur)
        }
        const list = [...map.values()].filter((r) => !search || `${r.code} ${r.name}`.toLowerCase().includes(search))
          .sort((a, b) => Number(b.total - a.total))
        rows = list.map((r) => ({
          code: r.code,
          productName: r.name,
          ...(r.packSize ? { packSize: r.packSize } : {}),
          quantitySold: r.qty.toString(),
          taxablePaise: r.taxable.toString(),
          gstPaise: r.gst.toString(),
          totalPaise: r.total.toString(),
        }))
        totals = {
          count: rows.length,
          totalPaise: list.reduce((s, r) => s + r.total, 0n).toString(),
        }
        break
      }

      case 'dealer-performance': {
        title = 'Dealer Performance Report'
        const [invoices, payments, returns] = await Promise.all([
          this.db.invoice.findMany({
            where: {
              companyId: actor.companyId,
              status: InvoiceStatus.APPROVED,
              dealerId: invDealerWhere,
              ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
            },
            select: { dealerId: true, totalPaise: true },
          }),
          this.db.payment.findMany({
            where: {
              companyId: actor.companyId,
              status: PaymentStatus.APPROVED,
              dealerId: invDealerWhere,
              ...(from || to ? { collectedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
            },
            select: { dealerId: true, amountPaise: true },
          }),
          this.db.salesReturn.findMany({
            where: {
              companyId: actor.companyId,
              status: ReturnStatus.APPROVED,
              dealerId: invDealerWhere,
              ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
            },
            select: { dealerId: true, totalPaise: true },
          }),
        ])
        rows = allowedDealers
          .filter((d) => !search || `${d.dealerCode} ${d.businessName}`.toLowerCase().includes(search))
          .map((d) => {
            const billed = invoices.filter((i) => i.dealerId === d.id).reduce((s, i) => s + i.totalPaise, 0n)
            const paid = payments.filter((p) => p.dealerId === d.id).reduce((s, p) => s + p.amountPaise, 0n)
            const ret = returns.filter((r) => r.dealerId === d.id).reduce((s, r) => s + r.totalPaise, 0n)
            return {
              dealerCode: d.dealerCode,
              dealerName: d.businessName,
              state: d.state ?? '',
              billedPaise: billed.toString(),
              paidPaise: paid.toString(),
              returnsPaise: ret.toString(),
              netSalesPaise: (billed - ret).toString(),
            }
          })
          .sort((a, b) => Number(BigInt(b.billedPaise) - BigInt(a.billedPaise)))
        totals = {
          count: rows.length,
          billedPaise: invoices.reduce((s, i) => s + i.totalPaise, 0n).toString(),
          paidPaise: payments.reduce((s, p) => s + p.amountPaise, 0n).toString(),
        }
        break
      }

      case 'employee-performance': {
        title = 'Employee Performance Report'
        const empWhere: Prisma.UserWhereInput = {
          companyId: actor.companyId,
          role: { notIn: Array.from(PARTNER_ROLES) },
          ...(COMPANY_WIDE_ROLES.has(actor.role as Role)
            ? {}
            : actor.role === 'SALES_MANAGER'
              ? { OR: [{ id: actor.id }, { reportingManagerId: actor.id }] }
              : { id: actor.id }),
        }
        const emps = await this.db.user.findMany({
          where: empWhere,
          include: { employeeProfile: true },
          orderBy: { name: 'asc' },
        })
        const [invoices, payments] = await Promise.all([
          this.db.invoice.findMany({
            where: {
              companyId: actor.companyId,
              status: InvoiceStatus.APPROVED,
              ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
            },
            select: { createdById: true, totalPaise: true },
          }),
          this.db.payment.findMany({
            where: {
              companyId: actor.companyId,
              status: PaymentStatus.APPROVED,
              ...(from || to ? { collectedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
            },
            select: { createdById: true, amountPaise: true },
          }),
        ])
        rows = emps
          .filter((e) => !search || `${e.name} ${e.employeeId ?? ''} ${e.territory ?? ''}`.toLowerCase().includes(search))
          .map((e) => {
            const target = e.employeeProfile?.monthlyTargetPaise ?? 0n
            const sales = invoices.filter((i) => i.createdById === e.id).reduce((s, i) => s + i.totalPaise, 0n)
            const coll = payments.filter((p) => p.createdById === e.id).reduce((s, p) => s + p.amountPaise, 0n)
            return {
              employeeCode: e.employeeId ?? '',
              name: e.name,
              role: e.role,
              territory: e.territory ?? '',
              targetPaise: target.toString(),
              approvedSalesPaise: sales.toString(),
              approvedCollectionsPaise: coll.toString(),
              achievementPercent: target > 0n ? Number((Number(sales) / Number(target) * 100).toFixed(1)) : 0,
            }
          })
        totals = { count: rows.length }
        break
      }

      case 'returns': {
        title = 'Sales Returns & Credit Notes Report'
        const returns = await this.db.salesReturn.findMany({
          where: {
            companyId: actor.companyId,
            dealerId: invDealerWhere,
            ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: {
            dealer: { select: { dealerCode: true, businessName: true } },
            invoice: { select: { invoiceNumber: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
        const filtered = returns.filter((r) => !search || `${r.creditNoteNumber} ${r.invoice.invoiceNumber} ${r.dealer.businessName}`.toLowerCase().includes(search))
        rows = filtered.map((r) => ({
          creditNoteNumber: r.creditNoteNumber,
          date: r.createdAt.toISOString().slice(0, 10),
          invoiceNumber: r.invoice.invoiceNumber,
          dealerName: r.dealer.businessName,
          reason: r.reason,
          status: r.status,
          totalPaise: r.totalPaise.toString(),
        }))
        totals = {
          count: rows.length,
          approvedCreditPaise: filtered.filter((r) => r.status === ReturnStatus.APPROVED).reduce((s, r) => s + r.totalPaise, 0n).toString(),
        }
        break
      }

      case 'inventory': {
        title = 'Inventory Balance Report'
        const balances = await this.db.stockBalance.findMany({
          where: {
            companyId: actor.companyId,
            ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
            ...(query.productId ? { sku: { productId: query.productId } } : {}),
          },
          include: {
            sku: { select: { code: true, mrpPaise: true, reorderLevel: true, product: { select: { name: true } } } },
            warehouse: { select: { code: true, name: true } },
          },
          orderBy: [{ warehouse: { name: 'asc' } }, { sku: { code: 'asc' } }],
        })
        const filtered = balances.filter((b) => !search || `${b.sku.code} ${b.sku.product.name} ${b.batchNo} ${b.warehouse.name}`.toLowerCase().includes(search))
        rows = filtered.map((b) => ({
          warehouse: `${b.warehouse.code} · ${b.warehouse.name}`,
          skuCode: b.sku.code,
          productName: b.sku.product.name,
          batchNo: b.batchNo || 'Default',
          expiryDate: b.expiryDate ? b.expiryDate.toISOString().slice(0, 10) : '',
          availableQuantity: b.quantity.toString(),
          quarantinedQuantity: b.quarantinedQuantity.toString(),
          damagedQuantity: b.damagedQuantity.toString(),
          expiredQuantity: b.expiredQuantity.toString(),
          reorderLevel: (b.reorderLevel.gt(0) ? b.reorderLevel : b.sku.reorderLevel).toString(),
        }))
        totals = {
          count: rows.length,
          availableTotal: filtered.reduce((s, b) => s.plus(b.quantity), new Prisma.Decimal(0)).toString(),
        }
        break
      }

      case 'stock-movements': {
        title = 'Stock Movement Ledger Report'
        const movements = await this.db.stockMovement.findMany({
          where: {
            companyId: actor.companyId,
            ...(query.warehouseId ? { warehouseId: query.warehouseId } : {}),
            ...(query.productId ? { sku: { productId: query.productId } } : {}),
            ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: {
            sku: { select: { code: true, product: { select: { name: true } } } },
            warehouse: { select: { code: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
          take: 1000,
        })
        const filtered = movements.filter((m) => !search || `${m.sku.code} ${m.sku.product.name} ${m.kind} ${m.note}`.toLowerCase().includes(search))
        rows = filtered.map((m) => ({
          date: m.createdAt.toISOString().slice(0, 10),
          kind: m.kind,
          direction: m.direction,
          warehouse: m.warehouse.code,
          skuCode: m.sku.code,
          productName: m.sku.product.name,
          batchNo: m.batchNo || 'Default',
          quantity: m.quantity.toString(),
          note: m.note,
        }))
        totals = { count: rows.length }
        break
      }

      case 'discounts': {
        title = 'Approved Discounts Report'
        const invoices = await this.db.invoice.findMany({
          where: {
            companyId: actor.companyId,
            status: InvoiceStatus.APPROVED,
            discountPaise: { gt: 0n },
            dealerId: invDealerWhere,
            ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: { dealer: { select: { dealerCode: true, businessName: true } } },
          orderBy: { approvedAt: 'desc' },
        })
        const filtered = invoices.filter((i) => !search || `${i.invoiceNumber} ${i.dealer.businessName}`.toLowerCase().includes(search))
        rows = filtered.map((i) => ({
          invoiceNumber: i.invoiceNumber,
          date: (i.approvedAt ?? i.createdAt).toISOString().slice(0, 10),
          dealerName: i.dealer.businessName,
          taxablePaise: i.taxablePaise.toString(),
          discountPaise: i.discountPaise.toString(),
          totalPaise: i.totalPaise.toString(),
        }))
        totals = {
          count: rows.length,
          discountPaise: filtered.reduce((s, r) => s + r.discountPaise, 0n).toString(),
        }
        break
      }

      case 'gst-sales': {
        title = 'GST Sales Summary Report'
        const invoices = await this.db.invoice.findMany({
          where: {
            companyId: actor.companyId,
            status: InvoiceStatus.APPROVED,
            dealerId: invDealerWhere,
            ...(from || to ? { approvedAt: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
          },
          include: {
            dealer: { select: { dealerCode: true, businessName: true, gstin: true, state: true } },
            items: true,
          },
          orderBy: { approvedAt: 'desc' },
        })
        const filtered = invoices.filter((i) => !search || `${i.invoiceNumber} ${i.dealer.businessName} ${i.dealer.gstin ?? ''}`.toLowerCase().includes(search))
        rows = filtered.map((i) => ({
          invoiceNumber: i.invoiceNumber,
          date: (i.approvedAt ?? i.createdAt).toISOString().slice(0, 10),
          dealerName: i.dealer.businessName,
          gstin: i.dealer.gstin ?? 'UNREGISTERED',
          state: i.dealer.state ?? '',
          hsnSummary: [...new Set(i.items.map((l) => l.hsnSnapshot).filter(Boolean))].join(', ') || '—',
          taxablePaise: i.taxablePaise.toString(),
          gstPaise: i.gstPaise.toString(),
          totalPaise: i.totalPaise.toString(),
        }))
        totals = {
          count: rows.length,
          taxablePaise: filtered.reduce((s, i) => s + i.taxablePaise, 0n).toString(),
          gstPaise: filtered.reduce((s, i) => s + i.gstPaise, 0n).toString(),
          totalPaise: filtered.reduce((s, i) => s + i.totalPaise, 0n).toString(),
        }
        break
      }
    }

    const total = rows.length
    const skip = (query.page - 1) * query.limit
    const paged = rows.slice(skip, skip + query.limit)

    return {
      type,
      title,
      generatedAt: new Date().toISOString(),
      data: paged,
      totals,
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    }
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
    const parties = await this.db.party.findMany({
      where: {
        companyId: actor.companyId,
        OR: [
          ...(assigned.length ? [{ id: { in: assigned.map((a) => a.partyId) } }] : []),
          { assignedTo: { in: [actor.id, ...teamIds] } },
        ],
      },
      select: { id: true },
    })
    return parties.map((p) => p.id)
  }
}

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  ApprovalStatus,
  InvoiceStatus,
  LedgerEntryKind,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ReturnStatus,
  StockMovementKind,
} from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { Request } from 'express'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { resolvePrice } from '../pricing/resolve-price'
import {
  CreateInvoiceDto,
  CreatePaymentDto,
  CreateSalesReturnDto,
  CreateWarehouseDto,
  OpeningStockDto,
  PaginationDto,
  UpdateCompanySettingsDto,
} from './commerce.dto'

const HALF_UP = Prisma.Decimal.ROUND_HALF_UP

@Injectable()
export class CommerceService {
  constructor(private readonly db: PrismaService) {}

  async settings(actor: AuthenticatedUser) {
    return this.db.companySettings.upsert({
      where: { companyId: actor.companyId },
      create: { companyId: actor.companyId },
      update: {},
    })
  }

  async updateSettings(actor: AuthenticatedUser, input: UpdateCompanySettingsDto, request: Request) {
    if (input.defaultWarehouseId && !await this.db.warehouse.findFirst({
      where: { id: input.defaultWarehouseId, companyId: actor.companyId, active: true },
      select: { id: true },
    })) throw new BadRequestException('Default warehouse is inactive or outside your company.')

    return this.db.$transaction(async (tx) => {
      const result = await tx.companySettings.upsert({
        where: { companyId: actor.companyId },
        create: {
          companyId: actor.companyId,
          defaultGstRateBasisPoints: input.defaultGstRateBasisPoints,
          maxDiscountBasisPoints: input.maxDiscountBasisPoints,
          defaultWarehouseId: input.defaultWarehouseId ?? null,
          updatedById: actor.id,
        },
        update: {
          defaultGstRateBasisPoints: input.defaultGstRateBasisPoints,
          maxDiscountBasisPoints: input.maxDiscountBasisPoints,
          defaultWarehouseId: input.defaultWarehouseId ?? null,
          updatedById: actor.id,
          version: { increment: 1 },
        },
      })
      await this.audit(tx, actor, request, 'COMPANY_SETTINGS_UPDATED', result.id, {
        defaultGstRateBasisPoints: result.defaultGstRateBasisPoints,
        maxDiscountBasisPoints: result.maxDiscountBasisPoints,
        defaultWarehouseId: result.defaultWarehouseId,
      })
      return result
    })
  }

  async warehouses(actor: AuthenticatedUser) {
    return this.db.warehouse.findMany({
      where: { companyId: actor.companyId },
      orderBy: [{ active: 'desc' }, { name: 'asc' }],
      take: 500,
    })
  }

  async createWarehouse(actor: AuthenticatedUser, input: CreateWarehouseDto, request: Request) {
    try {
      return await this.db.$transaction(async (tx) => {
        const warehouse = await tx.warehouse.create({
          data: {
            companyId: actor.companyId,
            code: input.code.trim().toUpperCase(),
            name: input.name.trim(),
          },
        })
        await this.audit(tx, actor, request, 'WAREHOUSE_CREATED', warehouse.id, { code: warehouse.code })
        return warehouse
      })
    } catch (error) {
      if (this.isUnique(error)) throw new ConflictException('Warehouse code already exists.')
      throw error
    }
  }

  async stock(actor: AuthenticatedUser) {
    const balances = await this.db.stockBalance.findMany({
      where: { companyId: actor.companyId },
      include: {
        sku: { select: { id: true, code: true, product: { select: { name: true } } } },
        warehouse: { select: { id: true, code: true, name: true } },
      },
      orderBy: [{ warehouse: { name: 'asc' } }, { sku: { code: 'asc' } }, { batchNo: 'asc' }],
      take: 2000,
    })
    return balances.map((balance) => ({ ...balance, quantity: balance.quantity.toString() }))
  }

  async stockMovements(actor: AuthenticatedUser, query: PaginationDto) {
    const where = { companyId: actor.companyId }
    const [total, rows] = await this.db.$transaction([
      this.db.stockMovement.count({ where }),
      this.db.stockMovement.findMany({
        where,
        include: {
          sku: { select: { id: true, code: true, product: { select: { name: true } } } },
          warehouse: { select: { id: true, code: true, name: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])
    return {
      data: rows.map((row) => ({ ...row, quantity: row.quantity.toString() })),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    }
  }

  async openingStock(actor: AuthenticatedUser, input: OpeningStockDto, request: Request) {
    const quantity = this.quantity(input.quantity)
    const batchNo = input.batchNo?.trim() ?? ''
    const existing = await this.db.stockMovement.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
    })
    if (existing) return { id: existing.id, duplicate: true }

    try {
      return await this.db.$transaction(async (tx) => {
        const [sku, warehouse] = await Promise.all([
          tx.sKU.findFirst({ where: { id: input.skuId, companyId: actor.companyId, active: true }, select: { id: true } }),
          tx.warehouse.findFirst({ where: { id: input.warehouseId, companyId: actor.companyId, active: true }, select: { id: true } }),
        ])
        if (!sku) throw new NotFoundException('SKU not found or inactive.')
        if (!warehouse) throw new NotFoundException('Warehouse not found or inactive.')

        const balance = await tx.stockBalance.upsert({
          where: {
            companyId_skuId_warehouseId_batchNo: {
              companyId: actor.companyId,
              skuId: input.skuId,
              warehouseId: input.warehouseId,
              batchNo,
            },
          },
          create: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.warehouseId,
            batchNo,
            expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
            quantity,
          },
          update: {
            quantity: { increment: quantity },
            expiryDate: input.expiryDate ? new Date(input.expiryDate) : undefined,
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        })
        const movement = await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.warehouseId,
            batchNo,
            expiryDate: input.expiryDate ? new Date(input.expiryDate) : null,
            kind: StockMovementKind.OPENING,
            quantity,
            referenceType: 'OPENING',
            referenceId: movementReference(input.idempotencyKey),
            idempotencyKey: input.idempotencyKey,
            note: 'Opening stock',
            createdById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'OPENING_STOCK_ADDED', movement.id, {
          skuId: input.skuId,
          quantity: quantity.toString(),
        })
        return { id: movement.id, quantity: balance.quantity.toString(), duplicate: false }
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const duplicate = await this.db.stockMovement.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
        })
        if (duplicate) return { id: duplicate.id, duplicate: true }
      }
      throw error
    }
  }

  async createInvoice(actor: AuthenticatedUser, input: CreateInvoiceDto, request: Request) {
    const existing = await this.db.invoice.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
      include: { items: true },
    })
    if (existing) {
      await this.assertDealerAccess(this.db, actor, existing.dealerId)
      return this.invoiceJson(existing)
    }
    if (new Set(input.items.map(({ skuId }) => skuId)).size !== input.items.length) {
      throw new BadRequestException('Each SKU may appear only once on an invoice.')
    }

    try {
      const result = await this.db.$transaction(async (tx) => {
        const dealer = await tx.party.findFirst({
          where: { id: input.dealerId, companyId: actor.companyId, active: true },
        })
        if (!dealer) throw new NotFoundException('Dealer not found or inactive.')
        await this.assertDealerAccess(tx, actor, dealer.id, dealer.assignedTo)

        const settings = await tx.companySettings.upsert({
          where: { companyId: actor.companyId },
          create: { companyId: actor.companyId },
          update: {},
        })
        const warehouseId = input.warehouseId ?? settings.defaultWarehouseId
        if (!warehouseId) throw new BadRequestException('Select or configure a warehouse before invoicing.')
        const warehouse = await tx.warehouse.findFirst({
          where: { id: warehouseId, companyId: actor.companyId, active: true },
          select: { id: true },
        })
        if (!warehouse) throw new BadRequestException('Warehouse is inactive or outside your company.')

        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${actor.companyId}:invoice-number`}, 0))::text`
        const year = new Date().getUTCFullYear()
        const prefix = `INV-${year}-`
        const latest = await tx.invoice.findFirst({
          where: { companyId: actor.companyId, invoiceNumber: { startsWith: prefix } },
          orderBy: { invoiceNumber: 'desc' },
          select: { invoiceNumber: true },
        })
        const lastSequence = latest ? Number(latest.invoiceNumber.slice(prefix.length)) : 0
        if (!Number.isSafeInteger(lastSequence) || lastSequence < 0) {
          throw new ConflictException('Invoice sequence is invalid; contact an administrator.')
        }
        const invoiceNumber = `${prefix}${String(lastSequence + 1).padStart(6, '0')}`
        const now = new Date()
        const rows: Array<{
          skuId: string
          quantity: Prisma.Decimal
          lineNumber: number
          descriptionSnapshot: string
          unitPricePaise: bigint
          discountBasisPoints: number
          discountPaise: bigint
          taxablePaise: bigint
          gstRateBasisPoints: number
          gstPaise: bigint
          totalPaise: bigint
          hsnSnapshot: string
        }> = []
        let subtotal = 0n
        let discountTotal = 0n
        let gstTotal = 0n
        let total = 0n
        let needsDiscountApproval = false

        for (const [index, item] of input.items.entries()) {
          const quantity = this.quantity(item.quantity)
          const sku = await tx.sKU.findFirst({
            where: { id: item.skuId, companyId: actor.companyId, active: true },
            include: { product: { select: { name: true, id: true } } },
          })
          if (!sku) throw new BadRequestException(`SKU ${item.skuId} is not active or does not exist.`)

          const priceRows = await tx.priceListItem.findMany({
            where: {
              companyId: actor.companyId,
              skuId: sku.id,
              priceList: { companyId: actor.companyId, channel: dealer.pricingCategory, active: true },
            },
            include: { priceList: true },
          })
          const price = resolvePrice(
            priceRows.map((row) => ({
              id: row.id,
              customerId: row.priceList.customerId,
              channel: row.priceList.channel,
              active: row.priceList.active,
              taxInclusive: row.priceList.taxInclusive,
              effectiveFrom: row.priceList.effectiveFrom,
              effectiveTo: row.priceList.effectiveTo,
              minimumQuantity: row.minimumQuantity,
              pricePaise: row.pricePaise,
              createdAt: row.createdAt,
            })),
            {
              channel: dealer.pricingCategory,
              customerId: dealer.id,
              quantity: item.quantity,
              date: now,
            },
          )
          if (!price) throw new BadRequestException(`No applicable price exists for SKU ${sku.code}.`)

          const tax = await tx.productTaxConfiguration.findFirst({
            where: {
              companyId: actor.companyId,
              productId: sku.productId,
              verifiedAt: { not: null },
              effectiveFrom: { lte: now },
              OR: [{ effectiveTo: null }, { effectiveTo: { gte: now } }],
            },
            orderBy: { effectiveFrom: 'desc' },
          })
          const taxBasisPoints = tax
            ? new Prisma.Decimal(tax.gstRate).mul(100).toDecimalPlaces(0).toNumber()
            : settings.defaultGstRateBasisPoints
          const discountBasisPoints = item.discountBasisPoints ?? 0
          needsDiscountApproval ||= discountBasisPoints > settings.maxDiscountBasisPoints
          const grossPaise = new Prisma.Decimal(price.pricePaise.toString())
            .mul(quantity).toDecimalPlaces(0, HALF_UP)
          const discountPaise = grossPaise.mul(discountBasisPoints).div(10000).toDecimalPlaces(0, HALF_UP)
          const afterDiscount = grossPaise.minus(discountPaise)
          const taxablePaise = price.taxInclusive
            ? afterDiscount.mul(10000).div(10000 + taxBasisPoints).toDecimalPlaces(0, HALF_UP)
            : afterDiscount
          const gstPaise = price.taxInclusive
            ? afterDiscount.minus(taxablePaise)
            : taxablePaise.mul(taxBasisPoints).div(10000).toDecimalPlaces(0, HALF_UP)
          const lineTotal = taxablePaise.plus(gstPaise)

          subtotal += BigInt(taxablePaise.toFixed(0))
          discountTotal += BigInt(discountPaise.toFixed(0))
          gstTotal += BigInt(gstPaise.toFixed(0))
          total += BigInt(lineTotal.toFixed(0))
          rows.push({
            skuId: sku.id,
            quantity,
            lineNumber: index + 1,
            descriptionSnapshot: sku.product.name,
            unitPricePaise: price.pricePaise,
            discountBasisPoints,
            discountPaise: BigInt(discountPaise.toFixed(0)),
            taxablePaise: BigInt(taxablePaise.toFixed(0)),
            gstRateBasisPoints: taxBasisPoints,
            gstPaise: BigInt(gstPaise.toFixed(0)),
            totalPaise: BigInt(lineTotal.toFixed(0)),
            hsnSnapshot: tax?.hsnCode ?? '',
          })
        }

        const invoice = await tx.invoice.create({
          data: {
            companyId: actor.companyId,
            invoiceNumber,
            dealerId: dealer.id,
            warehouseId,
            status: needsDiscountApproval ? InvoiceStatus.PENDING_DISCOUNT_APPROVAL : InvoiceStatus.PENDING_APPROVAL,
            taxablePaise: subtotal,
            discountPaise: discountTotal,
            gstPaise: gstTotal,
            totalPaise: total,
            idempotencyKey: input.idempotencyKey,
            createdById: actor.id,
            submittedAt: now,
            items: { create: rows },
          },
          include: { items: true },
        })
        await tx.approvalRequest.create({
          data: {
            companyId: actor.companyId,
            entityType: 'INVOICE',
            entityId: invoice.id,
            stage: needsDiscountApproval ? 'DISCOUNT' : 'INVOICE',
            requestedById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'INVOICE_SUBMITTED', invoice.id, {
          invoiceNumber,
          status: invoice.status,
          totalPaise: invoice.totalPaise.toString(),
        })
        return invoice
      })
      return this.invoiceJson(result)
    } catch (error) {
      if (this.isUnique(error)) {
        const duplicate = await this.db.invoice.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
          include: { items: true },
        })
        if (duplicate) {
          await this.assertDealerAccess(this.db, actor, duplicate.dealerId)
          return this.invoiceJson(duplicate)
        }
      }
      throw error
    }
  }

  async invoices(actor: AuthenticatedUser, query: PaginationDto) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const where: Prisma.InvoiceWhereInput = {
      companyId: actor.companyId,
      ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
    }
    const [total, data] = await this.db.$transaction([
      this.db.invoice.count({ where }),
      this.db.invoice.findMany({
        where,
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true } },
          items: { orderBy: { lineNumber: 'asc' } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])
    return {
      data: data.map((invoice) => this.invoiceJson(invoice)),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    }
  }

  async invoice(actor: AuthenticatedUser, id: string) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const invoice = await this.db.invoice.findFirst({
      where: {
        id,
        companyId: actor.companyId,
        ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
      },
      include: {
        dealer: { select: { id: true, dealerCode: true, businessName: true } },
        items: { orderBy: { lineNumber: 'asc' } },
      },
    })
    if (!invoice) throw new NotFoundException('Invoice not found.')
    return this.invoiceJson(invoice)
  }

  async approveDiscount(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id, companyId: actor.companyId, status: InvoiceStatus.PENDING_DISCOUNT_APPROVAL },
      })
      if (!invoice) throw new NotFoundException('Invoice is not awaiting discount approval.')
      if (invoice.createdById === actor.id) throw new ForbiddenException('You cannot approve your own discount request.')
      await this.assertDealerAccess(tx, actor, invoice.dealerId)
      const changed = await tx.invoice.updateMany({
        where: { id, companyId: actor.companyId, status: InvoiceStatus.PENDING_DISCOUNT_APPROVAL, discountApprovedAt: null },
        data: {
          discountApprovedById: actor.id,
          discountApprovedAt: new Date(),
          status: InvoiceStatus.PENDING_APPROVAL,
          version: { increment: 1 },
          updatedAt: new Date(),
        },
      })
      if (!changed.count) throw new ConflictException('Discount approval was already processed.')
      await this.decideApproval(tx, actor, 'INVOICE', id, 'DISCOUNT')
      await tx.approvalRequest.create({
        data: { companyId: actor.companyId, entityType: 'INVOICE', entityId: id, stage: 'INVOICE', requestedById: invoice.createdById },
      })
      await this.audit(tx, actor, request, 'INVOICE_DISCOUNT_APPROVED', id, {})
      return { id, status: InvoiceStatus.PENDING_APPROVAL }
    })
  }

  async approveInvoice(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id, companyId: actor.companyId, status: InvoiceStatus.PENDING_APPROVAL },
        include: { items: { orderBy: { lineNumber: 'asc' } } },
      })
      if (!invoice) throw new NotFoundException('Invoice is not awaiting approval.')
      if (invoice.createdById === actor.id) throw new ForbiddenException('You cannot approve your own invoice.')
      await this.assertDealerAccess(tx, actor, invoice.dealerId)
      if (!invoice.warehouseId) throw new BadRequestException('Invoice has no warehouse.')
      const now = new Date()
      const changed = await tx.invoice.updateMany({
        where: { id, companyId: actor.companyId, status: InvoiceStatus.PENDING_APPROVAL },
        data: {
          status: InvoiceStatus.APPROVED,
          approvedById: actor.id,
          approvedAt: now,
          version: { increment: 1 },
          updatedAt: now,
        },
      })
      if (!changed.count) throw new ConflictException('Invoice approval was already processed.')

      for (const item of invoice.items) {
        let remaining = item.quantity
        const balances = await tx.stockBalance.findMany({
          where: {
            companyId: actor.companyId,
            skuId: item.skuId,
            warehouseId: invoice.warehouseId,
            quantity: { gt: 0 },
          },
          orderBy: [{ expiryDate: 'asc' }, { updatedAt: 'asc' }, { id: 'asc' }],
        })
        const available = balances.reduce((sum, balance) => sum.plus(balance.quantity), new Prisma.Decimal(0))
        if (available.lt(remaining)) {
          throw new ConflictException(`Insufficient stock for SKU ${item.skuId}.`)
        }
        for (const balance of balances) {
          if (remaining.lte(0)) break
          const issued = Prisma.Decimal.min(balance.quantity, remaining)
          const updated = await tx.stockBalance.updateMany({
            where: { id: balance.id, companyId: actor.companyId, quantity: { gte: issued } },
            data: { quantity: { decrement: issued }, version: { increment: 1 }, updatedAt: now },
          })
          if (!updated.count) throw new ConflictException('Stock changed during invoice approval; retry the approval.')
          await tx.stockMovement.create({
            data: {
              companyId: actor.companyId,
              skuId: item.skuId,
              warehouseId: invoice.warehouseId,
              batchNo: balance.batchNo,
              expiryDate: balance.expiryDate,
              kind: StockMovementKind.OUTWARD,
              quantity: issued,
              referenceType: 'INVOICE',
              referenceId: invoice.id,
              idempotencyKey: `${invoice.id}:${item.skuId}:${balance.id}:OUT`,
              note: `Invoice ${invoice.invoiceNumber}`,
              createdById: actor.id,
            },
          })
          remaining = remaining.minus(issued)
        }
      }

      await tx.customerLedgerEntry.create({
        data: {
          companyId: actor.companyId,
          dealerId: invoice.dealerId,
          kind: LedgerEntryKind.INVOICE,
          debitPaise: invoice.totalPaise,
          sourceType: 'INVOICE',
          sourceId: invoice.id,
          idempotencyKey: `invoice:${invoice.id}`,
          description: `Invoice ${invoice.invoiceNumber}`,
          createdById: actor.id,
        },
      })
      await this.decideApproval(tx, actor, 'INVOICE', id, 'INVOICE')
      await this.audit(tx, actor, request, 'INVOICE_APPROVED', id, { totalPaise: invoice.totalPaise.toString() })
      return { id, invoiceNumber: invoice.invoiceNumber, status: InvoiceStatus.APPROVED, totalPaise: invoice.totalPaise.toString() }
    })
  }

  async createPayment(actor: AuthenticatedUser, input: CreatePaymentDto, request: Request) {
    const duplicate = await this.db.payment.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
    })
    if (duplicate) {
      await this.assertDealerAccess(this.db, actor, duplicate.dealerId)
      return this.paymentJson(duplicate)
    }
    const amountPaise = BigInt(input.amountPaise)
    try {
      return await this.db.$transaction(async (tx) => {
        const dealer = await tx.party.findFirst({
          where: { id: input.dealerId, companyId: actor.companyId, active: true },
          select: { id: true, assignedTo: true },
        })
        if (!dealer) throw new NotFoundException('Dealer not found or inactive.')
        await this.assertDealerAccess(tx, actor, dealer.id, dealer.assignedTo)
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${actor.companyId}:payment-number`}, 0))::text`
        const count = await tx.payment.count({ where: { companyId: actor.companyId } })
        const receiptNumber = `RCT-${new Date().getUTCFullYear()}-${String(count + 1).padStart(6, '0')}`
        const payment = await tx.payment.create({
          data: {
            companyId: actor.companyId,
            receiptNumber,
            dealerId: dealer.id,
            method: input.method,
            amountPaise,
            collectedAt: new Date(input.collectedAt),
            reference: input.reference?.trim() ?? '',
            idempotencyKey: input.idempotencyKey,
            createdById: actor.id,
          },
        })
        await tx.approvalRequest.create({
          data: {
            companyId: actor.companyId,
            entityType: 'PAYMENT',
            entityId: payment.id,
            stage: 'PAYMENT',
            requestedById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'PAYMENT_SUBMITTED', payment.id, {
          amountPaise: amountPaise.toString(),
          status: payment.status,
        })
        return this.paymentJson(payment)
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const existing = await this.db.payment.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
        })
        if (existing) {
          await this.assertDealerAccess(this.db, actor, existing.dealerId)
          return this.paymentJson(existing)
        }
      }
      throw error
    }
  }

  async payments(actor: AuthenticatedUser, query: PaginationDto) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const where: Prisma.PaymentWhereInput = {
      companyId: actor.companyId,
      ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
    }
    const [total, data] = await this.db.$transaction([
      this.db.payment.count({ where }),
      this.db.payment.findMany({
        where,
        include: { dealer: { select: { id: true, dealerCode: true, businessName: true } } },
        orderBy: [{ collectedAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])
    return {
      data: data.map((payment) => this.paymentJson(payment)),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    }
  }

  async approvePayment(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id, companyId: actor.companyId, status: PaymentStatus.PENDING_APPROVAL },
      })
      if (!payment) throw new NotFoundException('Payment is not awaiting approval.')
      if (payment.createdById === actor.id) throw new ForbiddenException('You cannot approve your own payment.')
      await this.assertDealerAccess(tx, actor, payment.dealerId)
      const status = payment.method === PaymentMethod.CHEQUE
        ? PaymentStatus.AWAITING_CLEARANCE
        : PaymentStatus.APPROVED
      const changed = await tx.payment.updateMany({
        where: { id, companyId: actor.companyId, status: PaymentStatus.PENDING_APPROVAL },
        data: { status, approvedById: actor.id, approvedAt: new Date(), version: { increment: 1 }, updatedAt: new Date() },
      })
      if (!changed.count) throw new ConflictException('Payment approval was already processed.')
      await this.decideApproval(tx, actor, 'PAYMENT', id, 'PAYMENT')
      if (status === PaymentStatus.APPROVED) await this.postPayment(tx, actor, payment)
      await this.audit(tx, actor, request, 'PAYMENT_APPROVED', id, { status })
      return { id, status }
    })
  }

  async rejectPayment(actor: AuthenticatedUser, id: string, reason: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id, companyId: actor.companyId, status: PaymentStatus.PENDING_APPROVAL },
      })
      if (!payment) throw new NotFoundException('Payment is not awaiting approval.')
      if (payment.createdById === actor.id) throw new ForbiddenException('You cannot reject your own payment.')
      await this.assertDealerAccess(tx, actor, payment.dealerId)
      const changed = await tx.payment.updateMany({
        where: { id, companyId: actor.companyId, status: PaymentStatus.PENDING_APPROVAL },
        data: {
          status: PaymentStatus.REJECTED,
          approvedById: actor.id,
          approvedAt: new Date(),
          rejectionReason: reason.trim(),
          version: { increment: 1 },
          updatedAt: new Date(),
        },
      })
      if (!changed.count) throw new ConflictException('Payment decision was already processed.')
      const decision = await tx.approvalRequest.updateMany({
        where: {
          companyId: actor.companyId,
          entityType: 'PAYMENT',
          entityId: id,
          stage: 'PAYMENT',
          status: ApprovalStatus.PENDING,
        },
        data: {
          status: ApprovalStatus.REJECTED,
          decidedById: actor.id,
          decidedAt: new Date(),
          decisionReason: reason.trim(),
        },
      })
      if (!decision.count) throw new ConflictException('Payment approval request is missing or already decided.')
      await this.audit(tx, actor, request, 'PAYMENT_REJECTED', id, { reason: reason.trim() })
      return { id, status: PaymentStatus.REJECTED }
    })
  }

  async clearCheque(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({
        where: { id, companyId: actor.companyId, status: PaymentStatus.AWAITING_CLEARANCE, method: PaymentMethod.CHEQUE },
      })
      if (!payment) throw new NotFoundException('Cheque is not awaiting clearance.')
      await this.assertDealerAccess(tx, actor, payment.dealerId)
      const changed = await tx.payment.updateMany({
        where: { id, companyId: actor.companyId, status: PaymentStatus.AWAITING_CLEARANCE },
        data: { status: PaymentStatus.APPROVED, version: { increment: 1 }, updatedAt: new Date() },
      })
      if (!changed.count) throw new ConflictException('Cheque clearance was already processed.')
      await this.postPayment(tx, actor, payment)
      await this.audit(tx, actor, request, 'CHEQUE_CLEARED', id, {})
      return { id, status: PaymentStatus.APPROVED }
    })
  }

  async createSalesReturn(actor: AuthenticatedUser, input: CreateSalesReturnDto, request: Request) {
    if (new Set(input.items.map(({ skuId }) => skuId)).size !== input.items.length) {
      throw new BadRequestException('Each SKU may appear only once on a return.')
    }
    const duplicate = await this.db.salesReturn.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
      include: { items: true },
    })
    if (duplicate) {
      await this.assertDealerAccess(this.db, actor, duplicate.dealerId)
      return this.returnJson(duplicate)
    }

    try {
      return await this.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${input.invoiceId}, 0))::text`
        const invoice = await tx.invoice.findFirst({
          where: { id: input.invoiceId, companyId: actor.companyId, status: InvoiceStatus.APPROVED },
          include: { items: true },
        })
        if (!invoice) throw new NotFoundException('Approved invoice not found.')
        await this.assertDealerAccess(tx, actor, invoice.dealerId)
        const soldBySku = new Map(invoice.items.map((item) => [item.skuId, item]))
        const existingReturns = await tx.salesReturnItem.findMany({
          where: { companyId: actor.companyId, salesReturn: { invoiceId: invoice.id } },
          include: { salesReturn: { select: { status: true } } },
        })
        const alreadyReturned = new Map<string, Prisma.Decimal>()
        for (const row of existingReturns) {
          if (
            row.salesReturn.status !== ReturnStatus.PENDING_APPROVAL &&
            row.salesReturn.status !== ReturnStatus.APPROVED
          ) continue
          alreadyReturned.set(row.skuId, (alreadyReturned.get(row.skuId) ?? new Prisma.Decimal(0)).plus(row.quantity))
        }
        const returnItems = input.items.map((item) => {
          const quantity = this.quantity(item.quantity)
          const soldItem = soldBySku.get(item.skuId)
          if (!soldItem) throw new BadRequestException(`SKU ${item.skuId} was not sold on this invoice.`)
          const remaining = soldItem.quantity.minus(alreadyReturned.get(item.skuId) ?? 0)
          if (quantity.gt(remaining)) throw new ConflictException(`Return quantity exceeds the remaining sold quantity for SKU ${item.skuId}.`)
          alreadyReturned.set(item.skuId, (alreadyReturned.get(item.skuId) ?? new Prisma.Decimal(0)).plus(quantity))
          const credit = new Prisma.Decimal(soldItem.totalPaise.toString())
            .mul(quantity).div(soldItem.quantity).toDecimalPlaces(0, HALF_UP)
          return {
            skuId: item.skuId,
            quantity,
            creditPaise: BigInt(credit.toFixed(0)),
            restock: item.restock ?? true,
            batchNo: item.batchNo?.trim() ?? '',
            expiryDate: item.expiryDate ? new Date(item.expiryDate) : null,
          }
        })
        const creditTotal = returnItems.reduce((sum, item) => sum + item.creditPaise, 0n)
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${actor.companyId}:credit-note-number`}, 0))::text`
        const count = await tx.salesReturn.count({ where: { companyId: actor.companyId } })
        const creditNoteNumber = `CN-${new Date().getUTCFullYear()}-${String(count + 1).padStart(6, '0')}`
        const created = await tx.salesReturn.create({
          data: {
            companyId: actor.companyId,
            creditNoteNumber,
            invoiceId: invoice.id,
            dealerId: invoice.dealerId,
            reason: input.reason.trim(),
            totalPaise: creditTotal,
            idempotencyKey: input.idempotencyKey,
            createdById: actor.id,
            items: { create: returnItems },
          },
          include: { items: true },
        })
        await tx.approvalRequest.create({
          data: { companyId: actor.companyId, entityType: 'SALES_RETURN', entityId: created.id, stage: 'RETURN', requestedById: actor.id },
        })
        await this.audit(tx, actor, request, 'SALES_RETURN_SUBMITTED', created.id, { totalPaise: creditTotal.toString() })
        return this.returnJson(created)
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const existing = await this.db.salesReturn.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
          include: { items: true },
        })
        if (existing) {
          await this.assertDealerAccess(this.db, actor, existing.dealerId)
          return this.returnJson(existing)
        }
      }
      throw error
    }
  }

  async returns(actor: AuthenticatedUser, query: PaginationDto) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const where: Prisma.SalesReturnWhereInput = {
      companyId: actor.companyId,
      ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
    }
    const [total, data] = await this.db.$transaction([
      this.db.salesReturn.count({ where }),
      this.db.salesReturn.findMany({
        where,
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true } },
          invoice: { select: { id: true, invoiceNumber: true } },
          items: {
            include: { sku: { select: { code: true, product: { select: { name: true } } } } },
            orderBy: { id: 'asc' },
          },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])
    return {
      data: data.map((entry) => this.returnJson(entry)),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    }
  }

  async approveReturn(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const entry = await tx.salesReturn.findFirst({
        where: { id, companyId: actor.companyId, status: ReturnStatus.PENDING_APPROVAL },
        include: { items: true, invoice: { select: { invoiceNumber: true, warehouseId: true } } },
      })
      if (!entry) throw new NotFoundException('Sales return is not awaiting approval.')
      if (entry.createdById === actor.id) throw new ForbiddenException('You cannot approve your own return.')
      await this.assertDealerAccess(tx, actor, entry.dealerId)
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${entry.invoiceId}, 0))::text`

      const changed = await tx.salesReturn.updateMany({
        where: { id, companyId: actor.companyId, status: ReturnStatus.PENDING_APPROVAL },
        data: { status: ReturnStatus.APPROVED, approvedById: actor.id, approvedAt: new Date(), version: { increment: 1 }, updatedAt: new Date() },
      })
      if (!changed.count) throw new ConflictException('Return approval was already processed.')
      const restockItems = entry.items.filter((item) => item.restock)
      if (restockItems.length && !entry.invoice.warehouseId) {
        throw new BadRequestException('The invoice has no warehouse to receive returned stock.')
      }
      for (const item of restockItems) {
        const batchNo = item.batchNo
        await tx.stockBalance.upsert({
          where: {
            companyId_skuId_warehouseId_batchNo: {
              companyId: actor.companyId,
              skuId: item.skuId,
              warehouseId: entry.invoice.warehouseId!,
              batchNo,
            },
          },
          create: {
            companyId: actor.companyId,
            skuId: item.skuId,
            warehouseId: entry.invoice.warehouseId!,
            batchNo,
            expiryDate: item.expiryDate,
            quantity: item.quantity,
          },
          update: {
            quantity: { increment: item.quantity },
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        })
        await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: item.skuId,
            warehouseId: entry.invoice.warehouseId!,
            batchNo,
            expiryDate: item.expiryDate,
            kind: StockMovementKind.RETURN,
            quantity: item.quantity,
            referenceType: 'SALES_RETURN',
            referenceId: entry.id,
            idempotencyKey: `${entry.id}:${item.skuId}:RETURN`,
            note: `Credit note for ${entry.invoice.invoiceNumber}`,
            createdById: actor.id,
          },
        })
      }
      await tx.customerLedgerEntry.create({
        data: {
          companyId: actor.companyId,
          dealerId: entry.dealerId,
          kind: LedgerEntryKind.SALES_RETURN,
          creditPaise: entry.totalPaise,
          sourceType: 'SALES_RETURN',
          sourceId: entry.id,
          idempotencyKey: `return:${entry.id}`,
          description: `Credit note ${entry.creditNoteNumber}`,
          createdById: actor.id,
        },
      })
      await this.decideApproval(tx, actor, 'SALES_RETURN', id, 'RETURN')
      await this.audit(tx, actor, request, 'SALES_RETURN_APPROVED', id, { totalPaise: entry.totalPaise.toString() })
      return { id, creditNoteNumber: entry.creditNoteNumber, status: ReturnStatus.APPROVED, totalPaise: entry.totalPaise.toString() }
    })
  }

  async outstanding(actor: AuthenticatedUser) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const [parties, entries] = await Promise.all([
      this.db.party.findMany({
        where: { companyId: actor.companyId, ...(dealerIds ? { id: { in: dealerIds } } : {}) },
        select: { id: true, dealerCode: true, businessName: true, assignedTo: true },
        orderBy: { businessName: 'asc' },
      }),
      this.db.customerLedgerEntry.findMany({
        where: { companyId: actor.companyId, ...(dealerIds ? { dealerId: { in: dealerIds } } : {}) },
        select: { dealerId: true, debitPaise: true, creditPaise: true },
      }),
    ])
    const balances = new Map<string, bigint>()
    for (const entry of entries) {
      balances.set(entry.dealerId, (balances.get(entry.dealerId) ?? 0n) + entry.debitPaise - entry.creditPaise)
    }
    return parties.map((party) => ({
      ...party,
      outstandingPaise: (balances.get(party.id) ?? 0n).toString(),
    }))
  }

  async ledger(actor: AuthenticatedUser, dealerId: string) {
    const dealer = await this.db.party.findFirst({
      where: { id: dealerId, companyId: actor.companyId, active: true },
      select: { id: true, dealerCode: true, businessName: true, assignedTo: true },
    })
    if (!dealer) throw new NotFoundException('Dealer not found.')
    await this.assertDealerAccess(this.db, actor, dealer.id, dealer.assignedTo)
    const entries = await this.db.customerLedgerEntry.findMany({
      where: { companyId: actor.companyId, dealerId },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    })
    let balance = 0n
    return {
      dealer,
      entries: entries.map((entry) => {
        balance += entry.debitPaise - entry.creditPaise
        return {
          ...entry,
          debitPaise: entry.debitPaise.toString(),
          creditPaise: entry.creditPaise.toString(),
          runningBalancePaise: balance.toString(),
        }
      }),
      closingBalancePaise: balance.toString(),
    }
  }

  private async postPayment(tx: Prisma.TransactionClient, actor: AuthenticatedUser, payment: {
    id: string
    companyId: string
    dealerId: string
    amountPaise: bigint
    receiptNumber: string
  }) {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${actor.companyId}:payment-allocation:${payment.dealerId}`}, 0))::text`
    const invoices = await tx.invoice.findMany({
      where: { companyId: actor.companyId, dealerId: payment.dealerId, status: InvoiceStatus.APPROVED },
      include: { allocations: { where: { payment: { status: PaymentStatus.APPROVED } } } },
      orderBy: [{ approvedAt: 'asc' }, { id: 'asc' }],
    })
    let unallocated = payment.amountPaise
    for (const invoice of invoices) {
      if (unallocated <= 0n) break
      const allocated = invoice.allocations.reduce((sum, row) => sum + row.amountPaise, 0n)
      const due = invoice.totalPaise - allocated
      if (due <= 0n) continue
      const amountPaise = due < unallocated ? due : unallocated
      await tx.paymentAllocation.create({
        data: {
          companyId: actor.companyId,
          paymentId: payment.id,
          invoiceId: invoice.id,
          amountPaise,
        },
      })
      unallocated -= amountPaise
    }
    await tx.customerLedgerEntry.create({
      data: {
        companyId: actor.companyId,
        dealerId: payment.dealerId,
        kind: LedgerEntryKind.PAYMENT,
        creditPaise: payment.amountPaise,
        sourceType: 'PAYMENT',
        sourceId: payment.id,
        idempotencyKey: `payment:${payment.id}`,
        description: `Receipt ${payment.receiptNumber}`,
        createdById: actor.id,
      },
    })
  }

  private async decideApproval(
    tx: Prisma.TransactionClient,
    actor: AuthenticatedUser,
    entityType: string,
    entityId: string,
    stage: string,
  ) {
    const result = await tx.approvalRequest.updateMany({
      where: { companyId: actor.companyId, entityType, entityId, stage, status: ApprovalStatus.PENDING },
      data: {
        status: ApprovalStatus.APPROVED,
        decidedById: actor.id,
        decidedAt: new Date(),
      },
    })
    if (!result.count) throw new ConflictException('Approval request is missing or already decided.')
  }

  private async assertDealerAccess(
    tx: Prisma.TransactionClient | PrismaService,
    actor: AuthenticatedUser,
    dealerId: string,
    assignedTo?: string | null,
  ) {
    if (actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN') return
    const allowedIds = await this.accessibleDealerIds(tx, actor)
    if (!allowedIds?.includes(dealerId) && assignedTo !== actor.id) {
      throw new ForbiddenException('You are not assigned to this dealer.')
    }
  }

  private async accessibleDealerIds(tx: Prisma.TransactionClient | PrismaService, actor: AuthenticatedUser) {
    if (actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN') return null
    const teamIds = actor.role === 'SALES_MANAGER'
      ? (await tx.user.findMany({
          where: { companyId: actor.companyId, reportingManagerId: actor.id, active: true },
          select: { id: true },
        })).map(({ id }) => id)
      : []
    const assigned = await tx.userCustomerAssignment.findMany({
      where: { companyId: actor.companyId, userId: actor.id },
      select: { partyId: true },
    })
    const parties = await tx.party.findMany({
      where: {
        companyId: actor.companyId,
        OR: [
          ...(assigned.length ? [{ id: { in: assigned.map(({ partyId }) => partyId) } }] : []),
          { assignedTo: { in: [actor.id, ...teamIds] } },
        ],
      },
      select: { id: true },
    })
    return parties.map(({ id }) => id)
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
        module: 'commerce',
        entityType: 'CommerceRecord',
        entityId,
        requestId: (request as Request & { requestId?: string }).requestId ?? randomUUID(),
        ipAddress: request.ip,
        userAgent: request.get('user-agent'),
        newValues,
      },
    })
  }

  private quantity(input: string) {
    let quantity: Prisma.Decimal
    try {
      quantity = new Prisma.Decimal(input)
    } catch {
      throw new BadRequestException('Quantity must be a positive decimal with at most three places.')
    }
    if (!quantity.isFinite() || quantity.lte(0) || quantity.decimalPlaces() > 3) {
      throw new BadRequestException('Quantity must be a positive decimal with at most three places.')
    }
    return quantity
  }

  private invoiceJson<T extends { taxablePaise: bigint; discountPaise: bigint; gstPaise: bigint; totalPaise: bigint; items?: Array<{ unitPricePaise: bigint; discountPaise: bigint; taxablePaise: bigint; gstPaise: bigint; totalPaise: bigint }> }>(invoice: T) {
    return {
      ...invoice,
      taxablePaise: invoice.taxablePaise.toString(),
      discountPaise: invoice.discountPaise.toString(),
      gstPaise: invoice.gstPaise.toString(),
      totalPaise: invoice.totalPaise.toString(),
      ...(invoice.items ? {
        items: invoice.items.map((item) => ({
          ...item,
          unitPricePaise: item.unitPricePaise.toString(),
          discountPaise: item.discountPaise.toString(),
          taxablePaise: item.taxablePaise.toString(),
          gstPaise: item.gstPaise.toString(),
          totalPaise: item.totalPaise.toString(),
        })),
      } : {}),
    }
  }

  private paymentJson<T extends { amountPaise: bigint }>(payment: T) {
    return { ...payment, amountPaise: payment.amountPaise.toString() }
  }

  private returnJson<T extends { totalPaise: bigint; items?: Array<{ creditPaise: bigint }> }>(entry: T) {
    return {
      ...entry,
      totalPaise: entry.totalPaise.toString(),
      ...(entry.items ? { items: entry.items.map((item) => ({ ...item, creditPaise: item.creditPaise.toString() })) } : {}),
    }
  }

  private isUnique(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
  }
}

function movementReference(idempotencyKey: string) {
  return idempotencyKey
}

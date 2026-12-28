import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import {
  ApprovalStatus,
  CreditNoteStatus,
  InvoiceStatus,
  LedgerEntryKind,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  ReturnStatus,
  SalesOrderStatus,
  StockMovementKind,
} from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { Request } from 'express'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { resolvePrice } from '../pricing/resolve-price'
import {
  ConvertSalesOrderDto,
  CreateSalesOrderDto,
  PaginationDto,
  SalesOrderQueryDto,
  StockAdjustmentDto,
  StockInwardDto,
  StockStatusTransferDto,
  UpdateWarehouseDto,
  WarehouseTransferDto,
} from './commerce.dto'

const HALF_UP = Prisma.Decimal.ROUND_HALF_UP

@Injectable()
export class CommerceExtendedService {
  constructor(private readonly db: PrismaService) {}

  async updateWarehouse(actor: AuthenticatedUser, id: string, input: UpdateWarehouseDto, request: Request) {
    return this.db.$transaction(async (tx) => {
      const changed = await tx.warehouse.updateMany({
        where: { id, companyId: actor.companyId, version: input.version },
        data: {
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.active !== undefined ? { active: input.active } : {}),
          ...(input.address !== undefined ? { address: input.address.trim() } : {}),
          ...(input.city !== undefined ? { city: input.city.trim() } : {}),
          ...(input.state !== undefined ? { state: input.state.trim() } : {}),
          version: { increment: 1 },
          updatedAt: new Date(),
        },
      })
      if (!changed.count) throw new ConflictException('Warehouse not found or version changed. Reload and retry.')
      const updated = await tx.warehouse.findFirstOrThrow({ where: { id, companyId: actor.companyId } })
      await this.audit(tx, actor, request, 'WAREHOUSE_UPDATED', id, {
        code: updated.code,
        active: updated.active,
      })
      return updated
    })
  }

  async stockInward(actor: AuthenticatedUser, input: StockInwardDto, request: Request) {
    const qty = this.quantity(input.quantity)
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
        const manufacturingDate = input.manufacturingDate ? new Date(input.manufacturingDate) : null
        const expiryDate = input.expiryDate ? new Date(input.expiryDate) : null
        if (manufacturingDate && expiryDate && expiryDate < manufacturingDate) {
          throw new BadRequestException('Expiry date cannot precede manufacturing date.')
        }
        const reorderLevel = input.reorderLevel ? this.nonNegativeQuantity(input.reorderLevel) : undefined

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
            manufacturingDate,
            expiryDate,
            quantity: qty,
            ...(reorderLevel !== undefined ? { reorderLevel } : {}),
          },
          update: {
            quantity: { increment: qty },
            ...(manufacturingDate ? { manufacturingDate } : {}),
            ...(expiryDate ? { expiryDate } : {}),
            ...(reorderLevel !== undefined ? { reorderLevel } : {}),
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
            manufacturingDate,
            expiryDate,
            kind: StockMovementKind.INWARD,
            direction: 'IN',
            sourceBucket: 'EXTERNAL',
            targetBucket: 'AVAILABLE',
            quantity: qty,
            referenceType: 'STOCK_INWARD',
            referenceId: input.idempotencyKey,
            idempotencyKey: input.idempotencyKey,
            note: input.note?.trim() || 'Stock inward',
            createdById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'STOCK_INWARD', movement.id, {
          skuId: input.skuId,
          warehouseId: input.warehouseId,
          quantity: qty.toString(),
          batchNo,
        })
        return { id: movement.id, quantity: balance.quantity.toString(), duplicate: false }
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const dup = await this.db.stockMovement.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
        })
        if (dup) return { id: dup.id, duplicate: true }
      }
      throw error
    }
  }

  async adjustStock(actor: AuthenticatedUser, input: StockAdjustmentDto, request: Request) {
    const qty = this.quantity(input.quantity)
    const batchNo = input.batchNo?.trim() ?? ''
    const existing = await this.db.stockMovement.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
    })
    if (existing) return { id: existing.id, duplicate: true }

    try {
      return await this.db.$transaction(async (tx) => {
        const [sku, warehouse] = await Promise.all([
          tx.sKU.findFirst({ where: { id: input.skuId, companyId: actor.companyId }, select: { id: true } }),
          tx.warehouse.findFirst({ where: { id: input.warehouseId, companyId: actor.companyId, active: true }, select: { id: true } }),
        ])
        if (!sku) throw new NotFoundException('SKU not found.')
        if (!warehouse) throw new NotFoundException('Warehouse not found or inactive.')

        let resultingQty: Prisma.Decimal
        if (input.deltaType === 'INCREASE') {
          const bal = await tx.stockBalance.upsert({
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
              quantity: qty,
            },
            update: {
              quantity: { increment: qty },
              version: { increment: 1 },
              updatedAt: new Date(),
            },
          })
          resultingQty = bal.quantity
        } else {
          const updated = await tx.stockBalance.updateMany({
            where: {
              companyId: actor.companyId,
              skuId: input.skuId,
              warehouseId: input.warehouseId,
              batchNo,
              quantity: { gte: qty },
            },
            data: { quantity: { decrement: qty }, version: { increment: 1 }, updatedAt: new Date() },
          })
          if (!updated.count) {
            throw new ConflictException('Insufficient available stock for this adjustment.')
          }
          const bal = await tx.stockBalance.findFirstOrThrow({
            where: { companyId: actor.companyId, skuId: input.skuId, warehouseId: input.warehouseId, batchNo },
          })
          resultingQty = bal.quantity
        }

        const movement = await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.warehouseId,
            batchNo,
            kind: StockMovementKind.ADJUSTMENT,
            direction: input.deltaType === 'INCREASE' ? 'IN' : 'OUT',
            sourceBucket: input.deltaType === 'INCREASE' ? 'EXTERNAL' : 'AVAILABLE',
            targetBucket: input.deltaType === 'INCREASE' ? 'AVAILABLE' : 'EXTERNAL',
            quantity: qty,
            referenceType: 'STOCK_ADJUSTMENT',
            referenceId: input.idempotencyKey,
            idempotencyKey: input.idempotencyKey,
            note: input.reason.trim(),
            createdById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'STOCK_ADJUSTED', movement.id, {
          deltaType: input.deltaType,
          quantity: qty.toString(),
          reason: input.reason.trim(),
        })
        return { id: movement.id, quantity: resultingQty.toString(), duplicate: false }
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const dup = await this.db.stockMovement.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
        })
        if (dup) return { id: dup.id, duplicate: true }
      }
      throw error
    }
  }

  async transferStockStatus(actor: AuthenticatedUser, input: StockStatusTransferDto, request: Request) {
    if (input.sourceBucket === input.targetBucket) {
      throw new BadRequestException('Source and target stock states must differ.')
    }
    const qty = this.quantity(input.quantity)
    const batchNo = input.batchNo?.trim() ?? ''
    const existing = await this.db.stockMovement.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
    })
    if (existing) return { id: existing.id, duplicate: true }

    const sourceField = input.sourceBucket === 'AVAILABLE' ? 'quantity' : 'quarantinedQuantity'
    const targetField =
      input.targetBucket === 'AVAILABLE'
        ? 'quantity'
        : input.targetBucket === 'QUARANTINED'
          ? 'quarantinedQuantity'
          : input.targetBucket === 'DAMAGED'
            ? 'damagedQuantity'
            : 'expiredQuantity'

    const movementKind =
      input.targetBucket === 'DAMAGED'
        ? StockMovementKind.DAMAGED
        : input.targetBucket === 'EXPIRED'
          ? StockMovementKind.EXPIRED
          : input.targetBucket === 'QUARANTINED'
            ? StockMovementKind.QUARANTINE
            : StockMovementKind.ADJUSTMENT

    try {
      return await this.db.$transaction(async (tx) => {
        const updated = await tx.stockBalance.updateMany({
          where: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.warehouseId,
            batchNo,
            [sourceField]: { gte: qty },
          },
          data: {
            [sourceField]: { decrement: qty },
            [targetField]: { increment: qty },
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        })
        if (!updated.count) {
          throw new ConflictException(`Insufficient ${input.sourceBucket.toLowerCase()} stock to move.`)
        }
        const movement = await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.warehouseId,
            batchNo,
            kind: movementKind,
            direction: 'MOVE',
            sourceBucket: input.sourceBucket,
            targetBucket: input.targetBucket,
            quantity: qty,
            referenceType: 'STOCK_STATUS_MOVE',
            referenceId: input.idempotencyKey,
            idempotencyKey: input.idempotencyKey,
            note: input.reason.trim(),
            createdById: actor.id,
          },
        })
        await this.audit(tx, actor, request, 'STOCK_STATUS_MOVED', movement.id, {
          from: input.sourceBucket,
          to: input.targetBucket,
          quantity: qty.toString(),
          reason: input.reason.trim(),
        })
        return { id: movement.id, duplicate: false }
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const dup = await this.db.stockMovement.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
        })
        if (dup) return { id: dup.id, duplicate: true }
      }
      throw error
    }
  }

  async transferWarehouse(actor: AuthenticatedUser, input: WarehouseTransferDto, request: Request) {
    if (input.fromWarehouseId === input.toWarehouseId) {
      throw new BadRequestException('Source and destination warehouses must be different.')
    }
    const qty = this.quantity(input.quantity)
    const batchNo = input.batchNo?.trim() ?? ''
    const outKey = `${input.idempotencyKey}:OUT`
    const inKey = `${input.idempotencyKey}:IN`
    const existing = await this.db.stockMovement.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: outKey },
    })
    if (existing) return { id: existing.id, duplicate: true }

    try {
      return await this.db.$transaction(async (tx) => {
        const [fromWh, toWh] = await Promise.all([
          tx.warehouse.findFirst({ where: { id: input.fromWarehouseId, companyId: actor.companyId, active: true } }),
          tx.warehouse.findFirst({ where: { id: input.toWarehouseId, companyId: actor.companyId, active: true } }),
        ])
        if (!fromWh) throw new NotFoundException('Source warehouse not found or inactive.')
        if (!toWh) throw new NotFoundException('Destination warehouse not found or inactive.')

        const sourceBal = await tx.stockBalance.findFirst({
          where: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.fromWarehouseId,
            batchNo,
          },
        })
        if (!sourceBal || sourceBal.quantity.lt(qty)) {
          throw new ConflictException('Insufficient available stock in source warehouse.')
        }

        const decremented = await tx.stockBalance.updateMany({
          where: {
            id: sourceBal.id,
            companyId: actor.companyId,
            quantity: { gte: qty },
          },
          data: { quantity: { decrement: qty }, version: { increment: 1 }, updatedAt: new Date() },
        })
        if (!decremented.count) {
          throw new ConflictException('Source stock changed concurrently; retry transfer.')
        }

        await tx.stockBalance.upsert({
          where: {
            companyId_skuId_warehouseId_batchNo: {
              companyId: actor.companyId,
              skuId: input.skuId,
              warehouseId: input.toWarehouseId,
              batchNo,
            },
          },
          create: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.toWarehouseId,
            batchNo,
            manufacturingDate: sourceBal.manufacturingDate,
            expiryDate: sourceBal.expiryDate,
            reorderLevel: sourceBal.reorderLevel,
            quantity: qty,
          },
          update: {
            quantity: { increment: qty },
            ...(sourceBal.manufacturingDate ? { manufacturingDate: sourceBal.manufacturingDate } : {}),
            ...(sourceBal.expiryDate ? { expiryDate: sourceBal.expiryDate } : {}),
            version: { increment: 1 },
            updatedAt: new Date(),
          },
        })

        const outMovement = await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.fromWarehouseId,
            toWarehouseId: input.toWarehouseId,
            batchNo,
            manufacturingDate: sourceBal.manufacturingDate,
            expiryDate: sourceBal.expiryDate,
            kind: StockMovementKind.TRANSFER_OUT,
            direction: 'OUT',
            sourceBucket: 'AVAILABLE',
            targetBucket: 'IN_TRANSIT',
            quantity: qty,
            referenceType: 'WAREHOUSE_TRANSFER',
            referenceId: input.idempotencyKey,
            idempotencyKey: outKey,
            note: input.note?.trim() || `Transfer to ${toWh.code}`,
            createdById: actor.id,
          },
        })
        await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: input.skuId,
            warehouseId: input.toWarehouseId,
            toWarehouseId: input.fromWarehouseId,
            batchNo,
            manufacturingDate: sourceBal.manufacturingDate,
            expiryDate: sourceBal.expiryDate,
            kind: StockMovementKind.TRANSFER_IN,
            direction: 'IN',
            sourceBucket: 'IN_TRANSIT',
            targetBucket: 'AVAILABLE',
            quantity: qty,
            referenceType: 'WAREHOUSE_TRANSFER',
            referenceId: input.idempotencyKey,
            idempotencyKey: inKey,
            note: input.note?.trim() || `Transfer from ${fromWh.code}`,
            createdById: actor.id,
          },
        })

        await this.audit(tx, actor, request, 'WAREHOUSE_TRANSFER', outMovement.id, {
          skuId: input.skuId,
          fromWarehouseId: input.fromWarehouseId,
          toWarehouseId: input.toWarehouseId,
          quantity: qty.toString(),
          batchNo,
        })
        return { id: outMovement.id, duplicate: false }
      })
    } catch (error) {
      if (this.isUnique(error)) {
        const dup = await this.db.stockMovement.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: outKey },
        })
        if (dup) return { id: dup.id, duplicate: true }
      }
      throw error
    }
  }

  async stockAlerts(actor: AuthenticatedUser) {
    const now = new Date()
    const cutoff = new Date(now)
    cutoff.setUTCDate(cutoff.getUTCDate() + 60)

    const balances = await this.db.stockBalance.findMany({
      where: { companyId: actor.companyId },
      include: {
        sku: { select: { id: true, code: true, reorderLevel: true, minimumStock: true, product: { select: { name: true } } } },
        warehouse: { select: { id: true, code: true, name: true, active: true } },
      },
      orderBy: [{ expiryDate: 'asc' }, { quantity: 'asc' }],
    })

    const lowStock = balances
      .filter((b) => {
        const threshold = b.reorderLevel.gt(0) ? b.reorderLevel : (b.sku.reorderLevel.gt(0) ? b.sku.reorderLevel : b.sku.minimumStock)
        return threshold.gt(0) && b.quantity.lte(threshold)
      })
      .map((b) => ({
        balanceId: b.id,
        skuId: b.skuId,
        skuCode: b.sku.code,
        productName: b.sku.product.name,
        warehouseId: b.warehouseId,
        warehouseCode: b.warehouse.code,
        warehouseName: b.warehouse.name,
        batchNo: b.batchNo,
        availableQuantity: b.quantity.toString(),
        reorderLevel: (b.reorderLevel.gt(0) ? b.reorderLevel : b.sku.reorderLevel).toString(),
      }))

    const nearExpiry = balances
      .filter((b) => b.expiryDate && b.expiryDate <= cutoff && b.quantity.gt(0))
      .map((b) => ({
        balanceId: b.id,
        skuId: b.skuId,
        skuCode: b.sku.code,
        productName: b.sku.product.name,
        warehouseCode: b.warehouse.code,
        batchNo: b.batchNo,
        expiryDate: b.expiryDate,
        expired: b.expiryDate! < now,
        availableQuantity: b.quantity.toString(),
      }))

    return { lowStock, nearExpiry }
  }

  async rejectInvoice(actor: AuthenticatedUser, id: string, reason: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: {
          id,
          companyId: actor.companyId,
          status: { in: [InvoiceStatus.PENDING_DISCOUNT_APPROVAL, InvoiceStatus.PENDING_APPROVAL] },
        },
      })
      if (!invoice) throw new NotFoundException('Invoice is not awaiting approval.')
      if (invoice.createdById === actor.id) throw new ForbiddenException('You cannot reject your own invoice.')
      await this.assertDealerAccess(tx, actor, invoice.dealerId)
      const now = new Date()
      const stage = invoice.status === InvoiceStatus.PENDING_DISCOUNT_APPROVAL ? 'DISCOUNT' : 'INVOICE'
      const changed = await tx.invoice.updateMany({
        where: { id, companyId: actor.companyId, status: invoice.status },
        data: {
          status: InvoiceStatus.REJECTED,
          rejectionReason: reason.trim(),
          rejectedById: actor.id,
          rejectedAt: now,
          version: { increment: 1 },
          updatedAt: now,
        },
      })
      if (!changed.count) throw new ConflictException('Invoice was already processed.')
      await tx.approvalRequest.updateMany({
        where: { companyId: actor.companyId, entityType: 'INVOICE', entityId: id, stage, status: ApprovalStatus.PENDING },
        data: { status: ApprovalStatus.REJECTED, decidedById: actor.id, decidedAt: now, decisionReason: reason.trim() },
      })
      await this.audit(tx, actor, request, 'INVOICE_REJECTED', id, { reason: reason.trim(), stage })
      return { id, status: InvoiceStatus.REJECTED, rejectionReason: reason.trim() }
    })
  }

  async reverseInvoice(actor: AuthenticatedUser, id: string, reason: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const invoice = await tx.invoice.findFirst({
        where: { id, companyId: actor.companyId },
        include: { items: true },
      })
      if (!invoice) throw new NotFoundException('Invoice not found.')
      if (invoice.status === InvoiceStatus.VOIDED) {
        return { id, status: InvoiceStatus.VOIDED, duplicate: true }
      }
      if (invoice.status !== InvoiceStatus.APPROVED) {
        throw new ConflictException('Only approved invoices can be reversed.')
      }
      await this.assertDealerAccess(tx, actor, invoice.dealerId)

      const activeReturns = await tx.salesReturn.count({
        where: {
          companyId: actor.companyId,
          invoiceId: id,
          status: { in: [ReturnStatus.PENDING_APPROVAL, ReturnStatus.APPROVED] },
        },
      })
      if (activeReturns > 0) {
        throw new ConflictException('Cannot reverse an invoice that has active or approved sales returns.')
      }

      const now = new Date()
      const changed = await tx.invoice.updateMany({
        where: { id, companyId: actor.companyId, status: InvoiceStatus.APPROVED },
        data: {
          status: InvoiceStatus.VOIDED,
          reversedById: actor.id,
          reversedAt: now,
          reversalReason: reason.trim(),
          version: { increment: 1 },
          updatedAt: now,
        },
      })
      if (!changed.count) throw new ConflictException('Invoice reversal was already processed.')

      await tx.paymentAllocation.deleteMany({
        where: { companyId: actor.companyId, invoiceId: id },
      })

      const outwardMovements = await tx.stockMovement.findMany({
        where: {
          companyId: actor.companyId,
          referenceType: 'INVOICE',
          referenceId: id,
          kind: StockMovementKind.OUTWARD,
        },
      })
      for (const m of outwardMovements) {
        await tx.stockBalance.upsert({
          where: {
            companyId_skuId_warehouseId_batchNo: {
              companyId: actor.companyId,
              skuId: m.skuId,
              warehouseId: m.warehouseId,
              batchNo: m.batchNo,
            },
          },
          create: {
            companyId: actor.companyId,
            skuId: m.skuId,
            warehouseId: m.warehouseId,
            batchNo: m.batchNo,
            expiryDate: m.expiryDate,
            quantity: m.quantity,
          },
          update: {
            quantity: { increment: m.quantity },
            version: { increment: 1 },
            updatedAt: now,
          },
        })
        await tx.stockMovement.create({
          data: {
            companyId: actor.companyId,
            skuId: m.skuId,
            warehouseId: m.warehouseId,
            batchNo: m.batchNo,
            expiryDate: m.expiryDate,
            kind: StockMovementKind.RETURN,
            direction: 'IN',
            sourceBucket: 'REVERSED_INVOICE',
            targetBucket: 'AVAILABLE',
            quantity: m.quantity,
            referenceType: 'INVOICE_REVERSAL',
            referenceId: invoice.id,
            idempotencyKey: `invoice-rev-stock:${m.id}`,
            note: `Reversal of Invoice ${invoice.invoiceNumber}: ${reason.trim()}`,
            createdById: actor.id,
          },
        })
      }

      const originalLedger = await tx.customerLedgerEntry.findFirst({
        where: { companyId: actor.companyId, sourceType: 'INVOICE', sourceId: invoice.id, kind: LedgerEntryKind.INVOICE },
        select: { id: true },
      })
      await tx.customerLedgerEntry.create({
        data: {
          companyId: actor.companyId,
          dealerId: invoice.dealerId,
          kind: LedgerEntryKind.REVERSAL,
          creditPaise: invoice.totalPaise,
          sourceType: 'INVOICE_REVERSAL',
          sourceId: invoice.id,
          reversalOfId: originalLedger?.id ?? null,
          idempotencyKey: `invoice-reversal:${invoice.id}`,
          description: `Reversal of Invoice ${invoice.invoiceNumber}: ${reason.trim()}`,
          createdById: actor.id,
        },
      })
      await this.audit(tx, actor, request, 'INVOICE_REVERSED', id, {
        invoiceNumber: invoice.invoiceNumber,
        reason: reason.trim(),
      })
      return { id, status: InvoiceStatus.VOIDED, duplicate: false }
    })
  }

  async reversePayment(actor: AuthenticatedUser, id: string, reason: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({ where: { id, companyId: actor.companyId } })
      if (!payment) throw new NotFoundException('Payment not found.')
      if (payment.status === PaymentStatus.REVERSED) {
        return { id, status: PaymentStatus.REVERSED, duplicate: true }
      }
      if (payment.status !== PaymentStatus.APPROVED) {
        throw new ConflictException('Only approved payments can be reversed.')
      }
      await this.assertDealerAccess(tx, actor, payment.dealerId)
      const now = new Date()
      const changed = await tx.payment.updateMany({
        where: { id, companyId: actor.companyId, status: PaymentStatus.APPROVED },
        data: {
          status: PaymentStatus.REVERSED,
          reversedAt: now,
          reversedById: actor.id,
          reversalReason: reason.trim(),
          version: { increment: 1 },
          updatedAt: now,
        },
      })
      if (!changed.count) throw new ConflictException('Payment reversal was already processed.')

      await tx.paymentAllocation.deleteMany({ where: { companyId: actor.companyId, paymentId: id } })
      const originalLedger = await tx.customerLedgerEntry.findFirst({
        where: { companyId: actor.companyId, sourceType: 'PAYMENT', sourceId: payment.id, kind: LedgerEntryKind.PAYMENT },
        select: { id: true },
      })
      await tx.customerLedgerEntry.create({
        data: {
          companyId: actor.companyId,
          dealerId: payment.dealerId,
          kind: LedgerEntryKind.REVERSAL,
          debitPaise: payment.amountPaise,
          sourceType: 'PAYMENT_REVERSAL',
          sourceId: payment.id,
          reversalOfId: originalLedger?.id ?? null,
          idempotencyKey: `payment-reversal:${payment.id}`,
          description: `Reversal of receipt ${payment.receiptNumber}: ${reason.trim()}`,
          createdById: actor.id,
        },
      })
      await this.audit(tx, actor, request, 'PAYMENT_REVERSED', id, {
        receiptNumber: payment.receiptNumber,
        reason: reason.trim(),
      })
      return { id, status: PaymentStatus.REVERSED, duplicate: false }
    })
  }

  async bounceCheque(actor: AuthenticatedUser, id: string, reason: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const payment = await tx.payment.findFirst({ where: { id, companyId: actor.companyId } })
      if (!payment) throw new NotFoundException('Cheque payment not found.')
      if (payment.method !== PaymentMethod.CHEQUE) {
        throw new BadRequestException('Only cheque payments can be marked as bounced.')
      }
      if (payment.status === PaymentStatus.BOUNCED) {
        return { id, status: PaymentStatus.BOUNCED, duplicate: true }
      }
      if (payment.status !== PaymentStatus.AWAITING_CLEARANCE && payment.status !== PaymentStatus.APPROVED) {
        throw new ConflictException('Cheque cannot be bounced from its current state.')
      }
      await this.assertDealerAccess(tx, actor, payment.dealerId)
      const wasCleared = payment.status === PaymentStatus.APPROVED
      const now = new Date()
      const changed = await tx.payment.updateMany({
        where: { id, companyId: actor.companyId, status: payment.status },
        data: {
          status: PaymentStatus.BOUNCED,
          bouncedAt: now,
          bouncedReason: reason.trim(),
          version: { increment: 1 },
          updatedAt: now,
        },
      })
      if (!changed.count) throw new ConflictException('Cheque status changed concurrently.')

      if (wasCleared) {
        await tx.paymentAllocation.deleteMany({ where: { companyId: actor.companyId, paymentId: id } })
        const originalLedger = await tx.customerLedgerEntry.findFirst({
          where: { companyId: actor.companyId, sourceType: 'PAYMENT', sourceId: payment.id, kind: LedgerEntryKind.PAYMENT },
          select: { id: true },
        })
        await tx.customerLedgerEntry.create({
          data: {
            companyId: actor.companyId,
            dealerId: payment.dealerId,
            kind: LedgerEntryKind.REVERSAL,
            debitPaise: payment.amountPaise,
            sourceType: 'PAYMENT_BOUNCE',
            sourceId: payment.id,
            reversalOfId: originalLedger?.id ?? null,
            idempotencyKey: `payment-bounce:${payment.id}`,
            description: `Bounced cheque ${payment.receiptNumber}: ${reason.trim()}`,
            createdById: actor.id,
          },
        })
      }
      await this.audit(tx, actor, request, 'CHEQUE_BOUNCED', id, {
        receiptNumber: payment.receiptNumber,
        wasCleared,
        reason: reason.trim(),
      })
      return { id, status: PaymentStatus.BOUNCED, wasCleared, duplicate: false }
    })
  }

  async rejectReturn(actor: AuthenticatedUser, id: string, reason: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const entry = await tx.salesReturn.findFirst({
        where: { id, companyId: actor.companyId, status: ReturnStatus.PENDING_APPROVAL },
      })
      if (!entry) throw new NotFoundException('Sales return is not awaiting approval.')
      if (entry.createdById === actor.id) throw new ForbiddenException('You cannot reject your own sales return.')
      await this.assertDealerAccess(tx, actor, entry.dealerId)
      const now = new Date()
      const changed = await tx.salesReturn.updateMany({
        where: { id, companyId: actor.companyId, status: ReturnStatus.PENDING_APPROVAL },
        data: {
          status: ReturnStatus.REJECTED,
          rejectionReason: reason.trim(),
          rejectedById: actor.id,
          rejectedAt: now,
          version: { increment: 1 },
          updatedAt: now,
        },
      })
      if (!changed.count) throw new ConflictException('Return decision was already processed.')
      await tx.approvalRequest.updateMany({
        where: { companyId: actor.companyId, entityType: 'SALES_RETURN', entityId: id, stage: 'RETURN', status: ApprovalStatus.PENDING },
        data: { status: ApprovalStatus.REJECTED, decidedById: actor.id, decidedAt: now, decisionReason: reason.trim() },
      })
      await this.audit(tx, actor, request, 'SALES_RETURN_REJECTED', id, { reason: reason.trim() })
      return { id, status: ReturnStatus.REJECTED, rejectionReason: reason.trim() }
    })
  }

  async creditNotes(actor: AuthenticatedUser, query: PaginationDto) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const where: Prisma.CreditNoteWhereInput = {
      companyId: actor.companyId,
      ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
      ...(query.dealerId ? { dealerId: query.dealerId } : {}),
      ...(query.search?.trim() ? {
        OR: [
          { creditNoteNumber: { contains: query.search.trim(), mode: 'insensitive' } },
          { dealer: { businessName: { contains: query.search.trim(), mode: 'insensitive' } } },
          { invoice: { invoiceNumber: { contains: query.search.trim(), mode: 'insensitive' } } },
        ],
      } : {}),
    }
    const [total, rows] = await this.db.$transaction([
      this.db.creditNote.count({ where }),
      this.db.creditNote.findMany({
        where,
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true } },
          invoice: { select: { id: true, invoiceNumber: true } },
          salesReturn: { select: { id: true, status: true, reason: true } },
        },
        orderBy: [{ issuedAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])
    return {
      data: rows.map((row) => ({
        ...row,
        amountPaise: row.amountPaise.toString(),
      })),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    }
  }

  async listSalesOrders(actor: AuthenticatedUser, query: SalesOrderQueryDto) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const where: Prisma.SalesOrderWhereInput = {
      companyId: actor.companyId,
      ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
      ...(query.dealerId ? { dealerId: query.dealerId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.search?.trim() ? {
        OR: [
          { orderNumber: { contains: query.search.trim(), mode: 'insensitive' } },
          { dealer: { businessName: { contains: query.search.trim(), mode: 'insensitive' } } },
        ],
      } : {}),
    }
    const [total, rows] = await this.db.$transaction([
      this.db.salesOrder.count({ where }),
      this.db.salesOrder.findMany({
        where,
        include: {
          dealer: { select: { id: true, dealerCode: true, businessName: true } },
          warehouse: { select: { id: true, code: true, name: true } },
          items: { orderBy: { lineNumber: 'asc' } },
          invoices: { select: { id: true, invoiceNumber: true, status: true, totalPaise: true } },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ])
    return {
      data: rows.map((order) => this.orderJson(order)),
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    }
  }

  async getSalesOrder(actor: AuthenticatedUser, id: string) {
    const dealerIds = await this.accessibleDealerIds(this.db, actor)
    const order = await this.db.salesOrder.findFirst({
      where: {
        id,
        companyId: actor.companyId,
        ...(dealerIds ? { dealerId: { in: dealerIds } } : {}),
      },
      include: {
        dealer: { select: { id: true, dealerCode: true, businessName: true } },
        warehouse: { select: { id: true, code: true, name: true } },
        items: { orderBy: { lineNumber: 'asc' } },
        invoices: { select: { id: true, invoiceNumber: true, status: true, totalPaise: true } },
      },
    })
    if (!order) throw new NotFoundException('Sales order not found.')
    return this.orderJson(order)
  }

  async createSalesOrder(actor: AuthenticatedUser, input: CreateSalesOrderDto, request: Request) {
    const existing = await this.db.salesOrder.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
      include: {
        dealer: { select: { id: true, dealerCode: true, businessName: true } },
        warehouse: { select: { id: true, code: true, name: true } },
        items: { orderBy: { lineNumber: 'asc' } },
        invoices: { select: { id: true, invoiceNumber: true, status: true, totalPaise: true } },
      },
    })
    if (existing) {
      await this.assertDealerAccess(this.db, actor, existing.dealerId)
      return this.orderJson(existing)
    }
    if (new Set(input.items.map(({ skuId }) => skuId)).size !== input.items.length) {
      throw new BadRequestException('Each SKU may appear only once on a sales order.')
    }

    try {
      const created = await this.db.$transaction(async (tx) => {
        const dealer = await tx.party.findFirst({ where: { id: input.dealerId, companyId: actor.companyId, active: true } })
        if (!dealer) throw new NotFoundException('Dealer not found or inactive.')
        await this.assertDealerAccess(tx, actor, dealer.id, dealer.assignedTo)
        const settings = await tx.companySettings.upsert({
          where: { companyId: actor.companyId },
          create: { companyId: actor.companyId },
          update: {},
        })
        const warehouseId = input.warehouseId ?? settings.defaultWarehouseId
        if (!warehouseId) throw new BadRequestException('Select or configure a warehouse for sales orders.')
        const warehouse = await tx.warehouse.findFirst({ where: { id: warehouseId, companyId: actor.companyId, active: true } })
        if (!warehouse) throw new BadRequestException('Warehouse is inactive or outside your company.')

        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${actor.companyId}:sales-order-number`}, 0))::text`
        const year = new Date().getUTCFullYear()
        const prefix = `SO-${year}-`
        const latest = await tx.salesOrder.findFirst({
          where: { companyId: actor.companyId, orderNumber: { startsWith: prefix } },
          orderBy: { orderNumber: 'desc' },
          select: { orderNumber: true },
        })
        const seq = latest ? Number(latest.orderNumber.slice(prefix.length)) + 1 : 1
        const orderNumber = `${prefix}${String(seq).padStart(6, '0')}`
        const now = new Date()

        let subtotal = 0n
        let discountTotal = 0n
        let gstTotal = 0n
        let grandTotal = 0n
        const rows: Prisma.SalesOrderItemCreateWithoutOrderInput[] = []

        for (const [index, item] of input.items.entries()) {
          const qty = this.quantity(item.quantity)
          const sku = await tx.sKU.findFirst({
            where: { id: item.skuId, companyId: actor.companyId, active: true },
            include: { product: { select: { name: true, id: true } } },
          })
          if (!sku) throw new BadRequestException(`SKU ${item.skuId} is inactive or missing.`)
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
            { channel: dealer.pricingCategory, customerId: dealer.id, quantity: item.quantity, date: now },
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
          const taxBps = tax
            ? new Prisma.Decimal(tax.gstRate).mul(100).toDecimalPlaces(0).toNumber()
            : settings.defaultGstRateBasisPoints
          const discountBps = item.discountBasisPoints ?? 0
          const gross = new Prisma.Decimal(price.pricePaise.toString()).mul(qty).toDecimalPlaces(0, HALF_UP)
          const disc = gross.mul(discountBps).div(10000).toDecimalPlaces(0, HALF_UP)
          const afterDisc = gross.minus(disc)
          const taxable = price.taxInclusive
            ? afterDisc.mul(10000).div(10000 + taxBps).toDecimalPlaces(0, HALF_UP)
            : afterDisc
          const gst = price.taxInclusive
            ? afterDisc.minus(taxable)
            : taxable.mul(taxBps).div(10000).toDecimalPlaces(0, HALF_UP)
          const lineTotal = taxable.plus(gst)

          subtotal += BigInt(taxable.toFixed(0))
          discountTotal += BigInt(disc.toFixed(0))
          gstTotal += BigInt(gst.toFixed(0))
          grandTotal += BigInt(lineTotal.toFixed(0))

          rows.push({
            company: { connect: { id: actor.companyId } },
            sku: { connect: { companyId_id: { companyId: actor.companyId, id: sku.id } } },
            lineNumber: index + 1,
            descriptionSnapshot: `${sku.product.name} (${sku.code})`,
            quantity: qty,
            unitPricePaise: price.pricePaise,
            discountBasisPoints: discountBps,
            discountPaise: BigInt(disc.toFixed(0)),
            taxablePaise: BigInt(taxable.toFixed(0)),
            gstRateBasisPoints: taxBps,
            gstPaise: BigInt(gst.toFixed(0)),
            totalPaise: BigInt(lineTotal.toFixed(0)),
          })
        }

        const status = input.submit === false ? SalesOrderStatus.DRAFT : SalesOrderStatus.PENDING_APPROVAL
        const order = await tx.salesOrder.create({
          data: {
            companyId: actor.companyId,
            orderNumber,
            dealerId: dealer.id,
            warehouseId,
            status,
            expectedDeliveryDate: input.expectedDeliveryDate ? new Date(input.expectedDeliveryDate) : null,
            remarks: input.remarks?.trim() ?? '',
            taxablePaise: subtotal,
            discountPaise: discountTotal,
            gstPaise: gstTotal,
            totalPaise: grandTotal,
            idempotencyKey: input.idempotencyKey,
            createdById: actor.id,
            items: { create: rows },
          },
          include: {
            dealer: { select: { id: true, dealerCode: true, businessName: true } },
            warehouse: { select: { id: true, code: true, name: true } },
            items: { orderBy: { lineNumber: 'asc' } },
            invoices: { select: { id: true, invoiceNumber: true, status: true, totalPaise: true } },
          },
        })
        await this.audit(tx, actor, request, 'SALES_ORDER_CREATED', order.id, {
          orderNumber,
          status,
          totalPaise: grandTotal.toString(),
        })
        return order
      })
      return this.orderJson(created)
    } catch (error) {
      if (this.isUnique(error)) {
        const dup = await this.db.salesOrder.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
          include: {
            dealer: { select: { id: true, dealerCode: true, businessName: true } },
            warehouse: { select: { id: true, code: true, name: true } },
            items: { orderBy: { lineNumber: 'asc' } },
            invoices: { select: { id: true, invoiceNumber: true, status: true, totalPaise: true } },
          },
        })
        if (dup) return this.orderJson(dup)
      }
      throw error
    }
  }

  async approveSalesOrder(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const order = await tx.salesOrder.findFirst({ where: { id, companyId: actor.companyId } })
      if (!order) throw new NotFoundException('Sales order not found.')
      if (order.status !== SalesOrderStatus.DRAFT && order.status !== SalesOrderStatus.PENDING_APPROVAL) {
        throw new ConflictException('Sales order is already confirmed or closed.')
      }
      await this.assertDealerAccess(tx, actor, order.dealerId)
      const now = new Date()
      const changed = await tx.salesOrder.updateMany({
        where: { id, companyId: actor.companyId, status: order.status },
        data: { status: SalesOrderStatus.CONFIRMED, approvedById: actor.id, approvedAt: now, version: { increment: 1 }, updatedAt: now },
      })
      if (!changed.count) throw new ConflictException('Sales order state changed concurrently.')
      await this.audit(tx, actor, request, 'SALES_ORDER_CONFIRMED', id, { orderNumber: order.orderNumber })
      return { id, status: SalesOrderStatus.CONFIRMED }
    })
  }

  async cancelSalesOrder(actor: AuthenticatedUser, id: string, request: Request) {
    return this.db.$transaction(async (tx) => {
      const order = await tx.salesOrder.findFirst({ where: { id, companyId: actor.companyId } })
      if (!order) throw new NotFoundException('Sales order not found.')
      if (order.status === SalesOrderStatus.FULFILLED || order.status === SalesOrderStatus.PARTIALLY_FULFILLED) {
        throw new ConflictException('Orders with converted invoices cannot be cancelled.')
      }
      if (order.status === SalesOrderStatus.CANCELLED) {
        return { id, status: SalesOrderStatus.CANCELLED }
      }
      await this.assertDealerAccess(tx, actor, order.dealerId)
      const changed = await tx.salesOrder.updateMany({
        where: { id, companyId: actor.companyId, status: order.status },
        data: { status: SalesOrderStatus.CANCELLED, version: { increment: 1 }, updatedAt: new Date() },
      })
      if (!changed.count) throw new ConflictException('Sales order state changed concurrently.')
      await this.audit(tx, actor, request, 'SALES_ORDER_CANCELLED', id, { orderNumber: order.orderNumber })
      return { id, status: SalesOrderStatus.CANCELLED }
    })
  }

  async convertSalesOrder(actor: AuthenticatedUser, id: string, input: ConvertSalesOrderDto, request: Request) {
    const existing = await this.db.invoice.findFirst({
      where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
      include: { dealer: { select: { id: true, dealerCode: true, businessName: true } }, items: { orderBy: { lineNumber: 'asc' } } },
    })
    if (existing) {
      await this.assertDealerAccess(this.db, actor, existing.dealerId)
      return this.invoiceJson(existing)
    }

    try {
      const result = await this.db.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`order-convert:${id}`}, 0))::text`
        const order = await tx.salesOrder.findFirst({
          where: { id, companyId: actor.companyId },
          include: {
            dealer: true,
            items: { include: { sku: { include: { product: { select: { id: true, name: true } } } } }, orderBy: { lineNumber: 'asc' } },
          },
        })
        if (!order) throw new NotFoundException('Sales order not found.')
        await this.assertDealerAccess(tx, actor, order.dealerId, order.dealer.assignedTo)
        if (order.status !== SalesOrderStatus.CONFIRMED && order.status !== SalesOrderStatus.PARTIALLY_FULFILLED) {
          throw new ConflictException(`Sales order in status ${order.status} cannot be converted to an invoice.`)
        }
        const settings = await tx.companySettings.upsert({
          where: { companyId: actor.companyId },
          create: { companyId: actor.companyId },
          update: {},
        })

        const orderItemById = new Map(order.items.map((item) => [item.id, item]))
        const linesToConvert = input.items?.length
          ? input.items.map((reqLine) => {
              const found = orderItemById.get(reqLine.orderItemId)
              if (!found) throw new BadRequestException(`Order item ${reqLine.orderItemId} does not belong to this order.`)
              return { orderItem: found, quantity: this.quantity(reqLine.quantity), discountBps: reqLine.discountBasisPoints ?? found.discountBasisPoints }
            })
          : order.items
              .filter((item) => item.quantity.gt(item.fulfilledQuantity))
              .map((item) => ({
                orderItem: item,
                quantity: item.quantity.minus(item.fulfilledQuantity),
                discountBps: item.discountBasisPoints,
              }))

        if (!linesToConvert.length) {
          throw new ConflictException('Order has no remaining unfulfilled quantities.')
        }
        if (new Set(linesToConvert.map((l) => l.orderItem.id)).size !== linesToConvert.length) {
          throw new BadRequestException('Each order item can appear only once per conversion.')
        }

        await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${`${actor.companyId}:invoice-number`}, 0))::text`
        const year = new Date().getUTCFullYear()
        const prefix = `INV-${year}-`
        const latest = await tx.invoice.findFirst({
          where: { companyId: actor.companyId, invoiceNumber: { startsWith: prefix } },
          orderBy: { invoiceNumber: 'desc' },
          select: { invoiceNumber: true },
        })
        const lastSeq = latest ? Number(latest.invoiceNumber.slice(prefix.length)) : 0
        const invoiceNumber = `${prefix}${String(lastSeq + 1).padStart(6, '0')}`
        const now = new Date()

        let subtotal = 0n
        let discountTotal = 0n
        let gstTotal = 0n
        let grandTotal = 0n
        let needsDiscountApproval = false

        const invoiceItems: Prisma.InvoiceItemCreateWithoutInvoiceInput[] = []

        for (const [index, line] of linesToConvert.entries()) {
          const remaining = line.orderItem.quantity.minus(line.orderItem.fulfilledQuantity)
          if (line.quantity.gt(remaining)) {
            throw new ConflictException(`Conversion quantity exceeds remaining unfulfilled quantity for ${line.orderItem.descriptionSnapshot}.`)
          }
          needsDiscountApproval ||= line.discountBps > settings.maxDiscountBasisPoints
          const gross = new Prisma.Decimal(line.orderItem.unitPricePaise.toString()).mul(line.quantity).toDecimalPlaces(0, HALF_UP)
          const disc = gross.mul(line.discountBps).div(10000).toDecimalPlaces(0, HALF_UP)
          const taxable = gross.minus(disc)
          const gst = taxable.mul(line.orderItem.gstRateBasisPoints).div(10000).toDecimalPlaces(0, HALF_UP)
          const lineTotal = taxable.plus(gst)

          subtotal += BigInt(taxable.toFixed(0))
          discountTotal += BigInt(disc.toFixed(0))
          gstTotal += BigInt(gst.toFixed(0))
          grandTotal += BigInt(lineTotal.toFixed(0))

          await tx.salesOrderItem.update({
            where: { id: line.orderItem.id },
            data: { fulfilledQuantity: { increment: line.quantity } },
          })

          invoiceItems.push({
            company: { connect: { id: actor.companyId } },
            sku: { connect: { companyId_id: { companyId: actor.companyId, id: line.orderItem.skuId } } },
            salesOrderItemId: line.orderItem.id,
            lineNumber: index + 1,
            descriptionSnapshot: line.orderItem.sku.product.name,
            quantity: line.quantity,
            unitPricePaise: line.orderItem.unitPricePaise,
            discountBasisPoints: line.discountBps,
            discountPaise: BigInt(disc.toFixed(0)),
            taxablePaise: BigInt(taxable.toFixed(0)),
            gstRateBasisPoints: line.orderItem.gstRateBasisPoints,
            gstPaise: BigInt(gst.toFixed(0)),
            totalPaise: BigInt(lineTotal.toFixed(0)),
          })
        }

        const refreshedItems = await tx.salesOrderItem.findMany({ where: { orderId: order.id } })
        const allFulfilled = refreshedItems.every((i) => i.fulfilledQuantity.gte(i.quantity))
        await tx.salesOrder.update({
          where: { id: order.id },
          data: {
            status: allFulfilled ? SalesOrderStatus.FULFILLED : SalesOrderStatus.PARTIALLY_FULFILLED,
            version: { increment: 1 },
            updatedAt: now,
          },
        })

        const dueDate = input.dueDate
          ? new Date(input.dueDate)
          : order.dealer.paymentTermsDays > 0
            ? new Date(now.getTime() + order.dealer.paymentTermsDays * 86400000)
            : null

        const invoice = await tx.invoice.create({
          data: {
            companyId: actor.companyId,
            invoiceNumber,
            dealerId: order.dealerId,
            warehouseId: order.warehouseId,
            salesOrderId: order.id,
            dueDate,
            status: needsDiscountApproval ? InvoiceStatus.PENDING_DISCOUNT_APPROVAL : InvoiceStatus.PENDING_APPROVAL,
            taxablePaise: subtotal,
            discountPaise: discountTotal,
            gstPaise: gstTotal,
            totalPaise: grandTotal,
            idempotencyKey: input.idempotencyKey,
            createdById: actor.id,
            submittedAt: now,
            items: { create: invoiceItems },
          },
          include: {
            dealer: { select: { id: true, dealerCode: true, businessName: true } },
            items: { orderBy: { lineNumber: 'asc' } },
          },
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
        await this.audit(tx, actor, request, 'SALES_ORDER_CONVERTED', order.id, {
          invoiceId: invoice.id,
          invoiceNumber,
          orderStatus: allFulfilled ? SalesOrderStatus.FULFILLED : SalesOrderStatus.PARTIALLY_FULFILLED,
        })
        return invoice
      })
      return this.invoiceJson(result)
    } catch (error) {
      if (this.isUnique(error)) {
        const dup = await this.db.invoice.findFirst({
          where: { companyId: actor.companyId, idempotencyKey: input.idempotencyKey },
          include: { dealer: { select: { id: true, dealerCode: true, businessName: true } }, items: { orderBy: { lineNumber: 'asc' } } },
        })
        if (dup) return this.invoiceJson(dup)
      }
      throw error
    }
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
    const quantity = new Prisma.Decimal(input)
    if (!quantity.isFinite() || quantity.lte(0) || quantity.decimalPlaces() > 3) {
      throw new BadRequestException('Quantity must be positive with at most three decimals.')
    }
    return quantity
  }

  private nonNegativeQuantity(input: string) {
    const quantity = new Prisma.Decimal(input)
    if (!quantity.isFinite() || quantity.lt(0) || quantity.decimalPlaces() > 3) {
      throw new BadRequestException('Quantity must be non-negative with at most three decimals.')
    }
    return quantity
  }

  private orderJson<T extends {
    taxablePaise: bigint
    discountPaise: bigint
    gstPaise: bigint
    totalPaise: bigint
    items: Array<{
      quantity: Prisma.Decimal
      fulfilledQuantity: Prisma.Decimal
      unitPricePaise: bigint
      discountPaise: bigint
      taxablePaise: bigint
      gstPaise: bigint
      totalPaise: bigint
    }>
    invoices?: Array<{ id: string; invoiceNumber: string; status: InvoiceStatus; totalPaise: bigint }>
  }>(order: T) {
    return {
      ...order,
      taxablePaise: order.taxablePaise.toString(),
      discountPaise: order.discountPaise.toString(),
      gstPaise: order.gstPaise.toString(),
      totalPaise: order.totalPaise.toString(),
      items: order.items.map((item) => ({
        ...item,
        quantity: item.quantity.toString(),
        fulfilledQuantity: item.fulfilledQuantity.toString(),
        unitPricePaise: item.unitPricePaise.toString(),
        discountPaise: item.discountPaise.toString(),
        taxablePaise: item.taxablePaise.toString(),
        gstPaise: item.gstPaise.toString(),
        totalPaise: item.totalPaise.toString(),
      })),
      ...(order.invoices ? {
        invoices: order.invoices.map((inv) => ({ ...inv, totalPaise: inv.totalPaise.toString() })),
      } : {}),
    }
  }

  private invoiceJson<T extends {
    taxablePaise: bigint
    discountPaise: bigint
    gstPaise: bigint
    totalPaise: bigint
    items?: Array<{ unitPricePaise: bigint; discountPaise: bigint; taxablePaise: bigint; gstPaise: bigint; totalPaise: bigint }>
  }>(invoice: T) {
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

  private isUnique(error: unknown): boolean {
    return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002'
  }
}

import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, PriceChannel } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { resolvePrice } from '../pricing/resolve-price'
import { CatalogNameDto, ConversionDto, PriceCreateDto, SkuCreateDto, SkuUpdateDto, TaxCreateDto, UnitCreateDto } from './catalog.dto'

@Injectable()
export class CatalogService {
  constructor(private readonly db: PrismaService) {}
  private skuView = { id: true, companyId: true, productId: true, code: true, barcode: true, packSize: true, unitId: true, packagingTypeId: true, unitsPerCarton: true, mrpPaise: true, active: true, version: true, createdAt: true, updatedAt: true, product: { select: { name: true } } } as const
  private skuJson<T extends { mrpPaise: bigint }>(value: T) { return { ...value, mrpPaise: value.mrpPaise.toString() } }
  private async audit(tx: Prisma.TransactionClient, actor: AuthenticatedUser, action: string, id: string) {
    await tx.auditLog.create({ data: { companyId: actor.companyId, actorId: actor.id, action, module: 'products', entityType: 'Catalog', entityId: id, requestId: randomUUID() } })
  }
  async listSkus(actor: AuthenticatedUser, productId?: string) {
    const rows = await this.db.sKU.findMany({ where: { companyId: actor.companyId, ...(productId ? { productId } : {}) }, select: this.skuView, orderBy: { code: 'asc' }, take: 500 })
    return rows.map((row) => this.skuJson(row))
  }
  async createSku(actor: AuthenticatedUser, productId: string, input: SkuCreateDto) {
    if (new Prisma.Decimal(input.packSize).lte(0)) throw new BadRequestException('Pack size must be positive.')
    if (!await this.db.product.findFirst({ where: { id: productId, companyId: actor.companyId, active: true } })) throw new NotFoundException('Product not found.')
    if (!await this.db.unitOfMeasurement.findFirst({ where: { id: input.unitId, companyId: actor.companyId, active: true } })) throw new BadRequestException('Unit not found.')
    if (input.packagingTypeId && !await this.db.packagingType.findFirst({ where: { id: input.packagingTypeId, companyId: actor.companyId, active: true } })) throw new BadRequestException('Packaging type not found.')
    try {
      return await this.db.$transaction(async (tx) => {
        const row = await tx.sKU.create({ data: { companyId: actor.companyId, productId, unitId: input.unitId, packagingTypeId: input.packagingTypeId, packSize: input.packSize, unitsPerCarton: input.unitsPerCarton, mrpPaise: BigInt(input.mrpPaise), barcode: input.barcode?.trim() || null, code: `SKU-${randomUUID().slice(0, 12).toUpperCase()}`, createdById: actor.id, updatedById: actor.id }, select: this.skuView })
        await this.audit(tx, actor, 'SKU_CREATED', row.id)
        return this.skuJson(row)
      })
    } catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('SKU code or barcode already exists.') ; throw error }
  }
  async updateSku(actor: AuthenticatedUser, id: string, input: SkuUpdateDto) {
    try {
      return await this.db.$transaction(async (tx) => {
        const changed = await tx.sKU.updateMany({ where: { id, companyId: actor.companyId, version: input.version }, data: { ...(input.active !== undefined ? { active: input.active } : {}), ...(input.barcode !== undefined ? { barcode: input.barcode.trim() || null } : {}), ...(input.mrpPaise !== undefined ? { mrpPaise: BigInt(input.mrpPaise) } : {}), updatedById: actor.id, version: { increment: 1 } } })
        if (!changed.count) throw new ConflictException('SKU not found or version has changed.')
        const row = await tx.sKU.findFirstOrThrow({ where: { id, companyId: actor.companyId }, select: this.skuView })
        await this.audit(tx, actor, 'SKU_UPDATED', id)
        return this.skuJson(row)
      })
    } catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Barcode already exists.') ; throw error }
  }
  async names(actor: AuthenticatedUser, kind: 'categories' | 'brands' | 'units' | 'packaging') {
    const where = { companyId: actor.companyId }
    if (kind === 'categories') return this.db.productCategory.findMany({ where, orderBy: { name: 'asc' } })
    if (kind === 'brands') return this.db.brand.findMany({ where, orderBy: { name: 'asc' } })
    if (kind === 'units') return this.db.unitOfMeasurement.findMany({ where, orderBy: { name: 'asc' } })
    return this.db.packagingType.findMany({ where, orderBy: { name: 'asc' } })
  }
  async createName(actor: AuthenticatedUser, kind: 'categories' | 'brands' | 'units' | 'packaging', input: CatalogNameDto | UnitCreateDto) {
    const name = input.name.trim()
    if (!name) throw new BadRequestException('Name is required.')
    try { return await this.db.$transaction(async (tx) => {
      const data = { companyId: actor.companyId, name }
      const row = kind === 'categories' ? await tx.productCategory.create({ data }) : kind === 'brands' ? await tx.brand.create({ data }) : kind === 'units' ? await tx.unitOfMeasurement.create({ data: { ...data, code: (input as UnitCreateDto).code.trim().toUpperCase() } }) : await tx.packagingType.create({ data })
      await this.audit(tx, actor, 'CATALOG_CREATED', row.id)
      return row
    }) } catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Name or code already exists.'); throw error }
  }
  async createPrice(actor: AuthenticatedUser, input: PriceCreateDto) {
    if (new Prisma.Decimal(input.minimumQuantity).lte(0)) throw new BadRequestException('Minimum quantity must be positive.')
    const from = new Date(input.effectiveFrom), to = input.effectiveTo ? new Date(input.effectiveTo) : null
    if (to && to < from) throw new BadRequestException('Effective dates are invalid.')
    if (!await this.db.sKU.findFirst({ where: { id: input.skuId, companyId: actor.companyId } })) throw new NotFoundException('SKU not found.')
    if (input.customerId && !await this.db.party.findFirst({ where: { id: input.customerId, companyId: actor.companyId } })) throw new BadRequestException('Customer not found.')
    return this.db.$transaction(async (tx) => {
      const prior = await tx.priceListItem.findFirst({
        where: {
          companyId: actor.companyId,
          skuId: input.skuId,
          minimumQuantity: input.minimumQuantity,
          priceList: { companyId: actor.companyId, channel: input.channel, active: true, customerId: input.customerId ?? null },
        },
        orderBy: { createdAt: 'desc' },
        select: { pricePaise: true },
      })
      const list = await tx.priceList.create({ data: { companyId: actor.companyId, name: `Price ${randomUUID().slice(0, 8)}`, channel: input.channel, customerId: input.customerId, taxInclusive: input.taxInclusive, effectiveFrom: from, effectiveTo: to, createdById: actor.id, updatedById: actor.id } })
      const item = await tx.priceListItem.create({ data: { companyId: actor.companyId, priceListId: list.id, skuId: input.skuId, minimumQuantity: input.minimumQuantity, pricePaise: BigInt(input.pricePaise) } })
      await tx.priceHistory.create({ data: { companyId: actor.companyId, priceListItemId: item.id, previousPaise: prior?.pricePaise ?? null, newPaise: item.pricePaise, reason: input.reason.trim(), changedById: actor.id } })
      await this.audit(tx, actor, 'PRICE_CREATED', item.id)
      return { id: item.id, pricePaise: item.pricePaise.toString(), previousPaise: prior?.pricePaise?.toString() ?? null }
    })
  }
  async priceHistory(actor: AuthenticatedUser, filter: { skuId?: string; productId?: string }) {
    const rows = await this.db.priceHistory.findMany({
      where: {
        companyId: actor.companyId,
        ...(filter.skuId || filter.productId ? {
          priceListItem: {
            ...(filter.skuId ? { skuId: filter.skuId } : {}),
            ...(filter.productId ? { sku: { productId: filter.productId } } : {}),
          },
        } : {}),
      },
      include: {
        actor: { select: { id: true, name: true, employeeId: true } },
        priceListItem: {
          include: {
            sku: { select: { id: true, code: true, packSize: true, product: { select: { id: true, name: true, code: true } } } },
            priceList: { select: { id: true, channel: true, taxInclusive: true, effectiveFrom: true, effectiveTo: true } },
          },
        },
      },
      orderBy: [{ changedAt: 'desc' }, { id: 'desc' }],
      take: 250,
    })
    return rows.map((row) => ({
      id: row.id,
      previousPaise: row.previousPaise !== null ? row.previousPaise.toString() : null,
      newPaise: row.newPaise.toString(),
      reason: row.reason,
      changedAt: row.changedAt,
      changedBy: row.actor,
      sku: row.priceListItem.sku,
      priceList: row.priceListItem.priceList,
      minimumQuantity: row.priceListItem.minimumQuantity.toString(),
    }))
  }
  async resolve(actor: AuthenticatedUser, query: Record<string, string>) {
    if (!query.skuId || !Object.values(PriceChannel).includes(query.channel as PriceChannel) || !query.quantity || !/^\d{4}-\d{2}-\d{2}$/.test(query.date ?? '')) throw new BadRequestException('SKU, channel, quantity and date are required.')
    // Customer-specific prices may expose commercial terms; limit selection to managers.
    if (query.customerId && !['SUPER_ADMIN', 'ADMIN'].includes(actor.role)) throw new BadRequestException('Customer-specific pricing is restricted.')
    const rows = await this.db.priceListItem.findMany({ where: { companyId: actor.companyId, skuId: query.skuId, priceList: { companyId: actor.companyId, channel: query.channel as PriceChannel, active: true } }, include: { priceList: true } })
    try {
      const result = resolvePrice(rows.map((row) => ({ id: row.id, customerId: row.priceList.customerId, channel: row.priceList.channel, active: row.priceList.active, taxInclusive: row.priceList.taxInclusive, effectiveFrom: row.priceList.effectiveFrom, effectiveTo: row.priceList.effectiveTo, minimumQuantity: row.minimumQuantity, pricePaise: row.pricePaise, createdAt: row.createdAt })), { channel: query.channel, customerId: query.customerId, quantity: query.quantity, date: new Date(`${query.date}T00:00:00Z`) })
      if (!result) throw new NotFoundException('No applicable price.')
      return { id: result.id, pricePaise: result.pricePaise.toString(), taxInclusive: result.taxInclusive }
    } catch (error) { if (error instanceof NotFoundException) throw error; throw new BadRequestException('Invalid price query.') }
  }
  async conversions(actor: AuthenticatedUser) { return this.db.unitConversion.findMany({ where: { companyId: actor.companyId }, orderBy: { createdAt: 'desc' }, take: 500 }) }
  async createConversion(actor: AuthenticatedUser, input: ConversionDto) {
    if (input.fromUnitId === input.toUnitId || new Prisma.Decimal(input.multiplier).lte(0)) throw new BadRequestException('Conversion units or multiplier are invalid.')
    const count = await this.db.unitOfMeasurement.count({ where: { companyId: actor.companyId, active: true, id: { in: [input.fromUnitId, input.toUnitId] } } })
    if (count !== 2) throw new BadRequestException('Both units must be active and in the same company.')
    try { return await this.db.$transaction(async (tx) => { const row = await tx.unitConversion.create({ data: { companyId: actor.companyId, ...input } }); await this.audit(tx, actor, 'UNIT_CONVERSION_CREATED', row.id); return row }) }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('Conversion already exists.'); throw error }
  }
  async taxes(actor: AuthenticatedUser) { return this.db.productTaxConfiguration.findMany({ where: { companyId: actor.companyId }, orderBy: { effectiveFrom: 'desc' }, take: 500 }) }
  async createTax(actor: AuthenticatedUser, input: TaxCreateDto) {
    const rates = [input.gstRate, input.cgstRate, input.sgstRate, input.igstRate, input.cessRate].map((v) => new Prisma.Decimal(v))
    if (rates.some((v) => v.lt(0) || v.gt(100)) || !rates[1].plus(rates[2]).equals(rates[0]) || !rates[3].equals(rates[0])) throw new BadRequestException('Tax rates must be between 0 and 100 and reconcile.')
    if (!await this.db.product.findFirst({ where: { id: input.productId, companyId: actor.companyId } })) throw new NotFoundException('Product not found.')
    try { return await this.db.$transaction(async (tx) => { const row = await tx.productTaxConfiguration.create({ data: { ...input, companyId: actor.companyId, effectiveFrom: new Date(input.effectiveFrom), createdById: actor.id } }); await this.audit(tx, actor, 'TAX_CONFIGURATION_CREATED', row.id); return row }) }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A tax configuration already exists for this date.'); throw error }
  }
  async verifyTax(actor: AuthenticatedUser, id: string) {
    return this.db.$transaction(async (tx) => {
      const changed = await tx.productTaxConfiguration.updateMany({ where: { id, companyId: actor.companyId, verifiedAt: null, createdById: { not: actor.id } }, data: { verifiedAt: new Date(), verifiedById: actor.id } })
      if (!changed.count) throw new BadRequestException('Configuration not found, already verified, or self-verification is prohibited.')
      await this.audit(tx, actor, 'TAX_CONFIGURATION_VERIFIED', id)
      return tx.productTaxConfiguration.findFirstOrThrow({ where: { id, companyId: actor.companyId } })
    })
  }
}

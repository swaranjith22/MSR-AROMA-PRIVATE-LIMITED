import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma, ProductKind } from '@prisma/client'
import { randomUUID } from 'node:crypto'
import { Request } from 'express'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'
import { CreateProductDto, ProductStatusDto, UpdateProductDto } from './products.dto'

@Injectable()
export class ProductsService {
  constructor(private readonly db: PrismaService) {}

  async list(actor: AuthenticatedUser, query: Record<string, unknown>) {
    const page = query.page === undefined ? 1 : Number(query.page)
    const limit = query.limit === undefined ? 25 : Number(query.limit)
    const kind = query.kind
    const active = query.active
    if (!Number.isInteger(page) || page < 1 || page > 100000 || !Number.isInteger(limit) || limit < 1 || limit > 100 ||
      (query.search !== undefined && (typeof query.search !== 'string' || query.search.length > 120)) ||
      (kind !== undefined && (typeof kind !== 'string' || !Object.values(ProductKind).includes(kind as ProductKind))) ||
      (active !== undefined && active !== 'true' && active !== 'false')) {
      throw new BadRequestException('Invalid product filters, pagination, or search.')
    }
    const where: Prisma.ProductWhereInput = {
      companyId: actor.companyId,
      ...(typeof query.search === 'string' && query.search.trim() ? {
        OR: [
          { name: { contains: query.search.trim(), mode: 'insensitive' } },
          { code: { contains: query.search.trim(), mode: 'insensitive' } },
        ],
      } : {}),
      ...(typeof kind === 'string' ? { kind: kind as ProductKind } : {}),
      ...(typeof active === 'string' ? { active: active === 'true' } : {}),
    }
    const [total, data] = await this.db.$transaction([this.db.product.count({ where }), this.db.product.findMany({ where, orderBy: [{ name: 'asc' }, { id: 'asc' }], skip: (page - 1) * limit, take: limit })])
    return { data, page, limit, total, totalPages: Math.ceil(total / limit) }
  }

  async get(actor: AuthenticatedUser, id: string) {
    const product = await this.db.product.findFirst({ where: { id, companyId: actor.companyId } })
    if (!product) throw new NotFoundException('Product not found.')
    return product
  }

  async create(actor: AuthenticatedUser, input: CreateProductDto, request: Request) {
    const name = input.name.trim()
    if (!name) throw new BadRequestException('Product name is required.')
    if (input.categoryId && !(await this.db.productCategory.findFirst({ where: { id: input.categoryId, companyId: actor.companyId, active: true } }))) throw new BadRequestException('Category is invalid.')
    if (input.brandId && !(await this.db.brand.findFirst({ where: { id: input.brandId, companyId: actor.companyId, active: true } }))) throw new BadRequestException('Brand is invalid.')
    return this.db.$transaction(async (tx) => {
      const product = await tx.product.create({ data: { companyId: actor.companyId, code: `PRD-${randomUUID().slice(0, 8).toUpperCase()}`, name, kind: input.kind, description: input.description?.trim() ?? '', imageReference: input.imageReference?.trim(), categoryId: input.categoryId, brandId: input.brandId, createdById: actor.id, updatedById: actor.id } })
      await this.audit(tx, actor, request, product.id, 'PRODUCT_CREATED', { name: product.name, code: product.code })
      return product
    })
  }

  async update(actor: AuthenticatedUser, id: string, input: UpdateProductDto | ProductStatusDto, request: Request) {
    const existing = await this.get(actor, id)
    const { version, ...fields } = input
    if ('name' in fields && fields.name !== undefined && !fields.name.trim()) throw new BadRequestException('Product name is required.')
    return this.db.$transaction(async (tx) => {
      const changed = await tx.product.updateMany({ where: { id, companyId: actor.companyId, version }, data: { ...fields, ...('name' in fields && fields.name !== undefined ? { name: fields.name.trim() } : {}), version: { increment: 1 }, updatedById: actor.id } })
      if (changed.count !== 1) throw new ConflictException('Product was changed by another user. Reload and try again.')
      const product = await tx.product.findFirstOrThrow({ where: { id, companyId: actor.companyId } })
      await this.audit(tx, actor, request, id, 'PRODUCT_UPDATED', { version: product.version, previousVersion: existing.version, changes: fields })
      return product
    })
  }

  async history(actor: AuthenticatedUser, id: string) {
    await this.get(actor, id)
    return this.db.auditLog.findMany({ where: { companyId: actor.companyId, module: 'products', entityId: id }, orderBy: { createdAt: 'desc' }, take: 100, select: { id: true, action: true, actorId: true, createdAt: true, newValues: true } })
  }

  private async audit(tx: Prisma.TransactionClient, actor: AuthenticatedUser, request: Request, id: string, action: string, values: Prisma.InputJsonObject) {
    await tx.auditLog.create({ data: { companyId: actor.companyId, actorId: actor.id, action, module: 'products', entityType: 'Product', entityId: id, requestId: (request as Request & { requestId?: string }).requestId ?? randomUUID(), newValues: values } })
  }
}

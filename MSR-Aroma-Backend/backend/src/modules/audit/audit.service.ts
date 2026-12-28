import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { Prisma } from '@prisma/client'
import { AuthenticatedUser } from '../../common/decorators/access.decorator'
import { PrismaService } from '../../database/prisma.service'

@Injectable()
export class AuditService {
  constructor(private readonly db: PrismaService) {}

  async list(actor: AuthenticatedUser, query: Record<string, unknown>) {
    const page = this.integer(query.page, 1, 100000)
    const limit = this.integer(query.limit, 25, 100)
    const where: Prisma.AuditLogWhereInput = {
      companyId: actor.companyId,
      ...(typeof query.action === 'string' ? { action: query.action } : {}),
      ...(typeof query.module === 'string' ? { module: query.module } : {}),
      ...(typeof query.actorId === 'string' ? { actorId: query.actorId } : {}),
      ...(typeof query.from === 'string' || typeof query.to === 'string'
        ? {
            createdAt: {
              ...(typeof query.from === 'string' ? { gte: this.date(query.from) } : {}),
              ...(typeof query.to === 'string' ? { lte: this.date(query.to) } : {}),
            },
          }
        : {}),
    }
    const [total, data] = await this.db.$transaction([
      this.db.auditLog.count({ where }),
      this.db.auditLog.findMany({
        where,
        select: {
          id: true,
          actorId: true,
          action: true,
          module: true,
          entityType: true,
          entityId: true,
          oldValues: true,
          newValues: true,
          requestId: true,
          ipAddress: true,
          userAgent: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ])
    return { data, page, limit, total, totalPages: Math.ceil(total / limit) }
  }

  async get(actor: AuthenticatedUser, id: string) {
    const entry = await this.db.auditLog.findFirst({
      where: { id, companyId: actor.companyId },
      select: {
        id: true,
        actorId: true,
        action: true,
        module: true,
        entityType: true,
        entityId: true,
        oldValues: true,
        newValues: true,
        requestId: true,
        ipAddress: true,
        userAgent: true,
        createdAt: true,
      },
    })
    if (!entry) throw new NotFoundException('Audit entry not found.')
    return entry
  }

  private integer(value: unknown, fallback: number, max: number) {
    const parsed = typeof value === 'string' ? Number(value) : fallback
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > max) throw new BadRequestException('Invalid pagination value.')
    return parsed
  }

  private date(value: string) {
    const parsed = new Date(value)
    if (Number.isNaN(parsed.getTime())) throw new BadRequestException('Invalid date filter.')
    return parsed
  }
}

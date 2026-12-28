import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { Prisma, PrismaClient } from '@prisma/client'
import { AsyncLocalStorage } from 'node:async_hooks'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly tenantTransaction = new AsyncLocalStorage<Prisma.TransactionClient>()

  constructor() {
    super()
    return new Proxy(this, {
      get: (target, property) => {
        const transaction = target.tenantTransaction.getStore()
        if (transaction && property === '$transaction') {
          return (work: unknown) => {
            if (typeof work === 'function') return work(transaction)
            if (Array.isArray(work)) return Promise.all(work)
            throw new TypeError('Unsupported nested Prisma transaction.')
          }
        }
        if (transaction && property in transaction) {
          return Reflect.get(transaction, property, transaction)
        }
        const value = Reflect.get(target, property, target) as unknown
        return typeof value === 'function' ? value.bind(target) : value
      },
    }) as this
  }

  async onModuleInit() {
    await this.$connect()
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }

  async withTenantContext<T>(companyId: string, userId: string, callback: () => Promise<T>): Promise<T> {
    if (this.tenantTransaction.getStore()) return callback()
    return this.$transaction(async (transaction) => {
      await transaction.$executeRaw`
        SELECT
          set_config('app.company_id', ${companyId}, true),
          set_config('app.user_id', ${userId}, true)
      `
      return this.tenantTransaction.run(transaction, callback)
    })
  }
}

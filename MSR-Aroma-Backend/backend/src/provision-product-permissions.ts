import { PrismaClient } from '@prisma/client'
import { provisionProductPermissions } from './modules/products/product-permissions'

const db = new PrismaClient()
provisionProductPermissions(db)
  .then(() => console.log('Product permissions provisioned.'))
  .catch((error: unknown) => { console.error(error); process.exitCode = 1 })
  .finally(() => db.$disconnect())

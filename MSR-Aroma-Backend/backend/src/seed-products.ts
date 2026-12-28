import { PrismaClient, ProductKind, PriceChannel } from '@prisma/client'

const database = new URL(process.env.DATABASE_URL ?? '')
if (process.env.NODE_ENV !== 'development' || !['127.0.0.1', 'localhost'].includes(database.hostname) || database.pathname !== '/msr_dev') throw new Error('Product seed is restricted to local msr_dev development.')
const db = new PrismaClient()
const names = ['Chilli Powder', 'Turmeric Powder', 'Coriander Powder', 'Garam Masala', 'Cumin Powder', 'Black Pepper', 'Cardamom', 'Cloves', 'Cinnamon', 'Mustard Seeds', 'Fennel Seeds', 'Fenugreek', 'Bay Leaf', 'Star Anise', 'Dry Ginger', 'Curry Powder', 'Biryani Masala', 'Kitchen King', 'Pepper Powder', 'Cumin Seeds', 'Coriander Seeds', 'Chilli Whole', 'Pouch Material', 'Carton Material', 'Label Material']
async function seed() {
  const companyId = 'demo'
  const actor = await db.user.findFirst({ where: { companyId, role: 'SUPER_ADMIN', active: true } })
  if (!actor) throw new Error('An active development Super Admin is required.')
  await db.$transaction(async (tx) => {
    const unit = await tx.unitOfMeasurement.upsert({ where: { companyId_code: { companyId, code: 'SYN-G' } }, create: { companyId, code: 'SYN-G', name: 'Synthetic grams' }, update: {} })
    const brand = await tx.brand.upsert({ where: { companyId_name: { companyId, name: 'Synthetic Demo Brand' } }, create: { companyId, name: 'Synthetic Demo Brand' }, update: {} })
    const categories = []
    for (let i = 1; i <= 10; i++) categories.push(await tx.productCategory.upsert({ where: { companyId_name: { companyId, name: `Synthetic Category ${i}` } }, create: { companyId, name: `Synthetic Category ${i}` }, update: {} }))
    for (let i = 0; i < names.length; i++) {
      const code = `SYN-PRODUCT-${String(i + 1).padStart(3, '0')}`
      // Leave any pre-existing record untouched, including its children.
      if (await tx.product.findUnique({ where: { companyId_code: { companyId, code } } })) continue
      const product = await tx.product.create({ data: { companyId, code, name: `Synthetic ${names[i]}`, kind: i >= 22 ? ProductKind.PACKAGING_MATERIAL : ProductKind.FINISHED_GOODS, categoryId: categories[i % categories.length].id, brandId: brand.id, createdById: actor.id, updatedById: actor.id } })
      await tx.productTaxConfiguration.create({ data: { companyId, productId: product.id, hsnCode: 'UNVERIFIED', classification: 'Synthetic - not CA verified', gstRate: 0, cgstRate: 0, sgstRate: 0, igstRate: 0, effectiveFrom: new Date('2026-01-01'), createdById: actor.id } })
      for (const size of [50, 100, 200]) {
        const sku = await tx.sKU.create({ data: { companyId, productId: product.id, unitId: unit.id, code: `${code}-${size}`, packSize: size, unitsPerCarton: 10, mrpPaise: 5000, createdById: actor.id, updatedById: actor.id } })
        const list = await tx.priceList.create({ data: { companyId, name: `Synthetic ${code}-${size}`, channel: PriceChannel.DIRECT_CUSTOMER, effectiveFrom: new Date('2026-01-01'), createdById: actor.id, updatedById: actor.id } })
        const item = await tx.priceListItem.create({ data: { companyId, priceListId: list.id, skuId: sku.id, pricePaise: 4500 } })
        await tx.priceHistory.create({ data: { companyId, priceListItemId: item.id, newPaise: 4500, reason: 'Synthetic development seed', changedById: actor.id } })
      }
    }
  }, { timeout: 60000 })
}
seed().then(() => console.log('Synthetic product seed complete.')).catch((error: unknown) => { console.error(error); process.exitCode = 1 }).finally(() => db.$disconnect())

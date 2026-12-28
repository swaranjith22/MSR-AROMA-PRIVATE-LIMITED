import { Prisma } from '@prisma/client'

/** A candidate has already been scoped to the authenticated company and SKU. */
export interface PriceCandidate {
  id: string
  customerId: string | null
  channel: string
  active: boolean
  taxInclusive: boolean
  effectiveFrom: Date
  effectiveTo: Date | null
  minimumQuantity: Prisma.Decimal
  pricePaise: bigint
  createdAt?: Date
}

/** Select the most specific eligible effective-dated price without float arithmetic. */
export function resolvePrice(candidates: PriceCandidate[], input: {
  customerId?: string
  channel: string
  quantity: string
  date: Date
}): PriceCandidate | null {
  let quantity: Prisma.Decimal
  try { quantity = new Prisma.Decimal(input.quantity) } catch { throw new Error('Invalid quantity.') }
  if (!quantity.isFinite() || quantity.lte(0) || quantity.decimalPlaces() > 3 || Number.isNaN(input.date.getTime())) {
    throw new Error('Quantity must be positive with at most three decimal places and the date must be valid.')
  }
  const eligible = candidates.filter((candidate) =>
    candidate.active && candidate.channel === input.channel &&
    (!candidate.customerId || candidate.customerId === input.customerId) &&
    candidate.effectiveFrom <= input.date && (!candidate.effectiveTo || candidate.effectiveTo >= input.date) &&
    candidate.minimumQuantity.lte(quantity),
  )
  eligible.sort((a, b) => {
    const specificity = Number(Boolean(b.customerId)) - Number(Boolean(a.customerId))
    if (specificity) return specificity
    const quantityOrder = b.minimumQuantity.comparedTo(a.minimumQuantity)
    if (quantityOrder) return quantityOrder
    const dateOrder = b.effectiveFrom.getTime() - a.effectiveFrom.getTime()
    return dateOrder || (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0) || a.id.localeCompare(b.id)
  })
  return eligible[0] ?? null
}

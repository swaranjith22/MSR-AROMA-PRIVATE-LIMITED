import test from 'node:test'
import assert from 'node:assert/strict'
import { Prisma } from '@prisma/client'
import { resolvePrice } from '../src/modules/pricing/resolve-price.ts'

const entry = (id, extra = {}) => ({ id, customerId: null, channel: 'RETAILER', active: true, taxInclusive: false, effectiveFrom: new Date('2026-01-01T00:00:00Z'), effectiveTo: null, minimumQuantity: new Prisma.Decimal('1'), pricePaise: 10000n, ...extra })
const input = { channel: 'RETAILER', customerId: 'c1', quantity: '12.000', date: new Date('2026-06-01T00:00:00Z') }

test('price resolution chooses customer-specific pricing then eligible quantity and date', () => {
  const prices = [entry('general', { minimumQuantity: new Prisma.Decimal('10') }), entry('special', { customerId: 'c1' }), entry('future', { customerId: 'c1', effectiveFrom: new Date('2027-01-01') })]
  assert.equal(resolvePrice(prices, input)?.id, 'special')
  assert.equal(resolvePrice(prices, { ...input, customerId: 'c2' })?.id, 'general')
})

test('price resolution respects expiry, minimum quantity and validates inputs', () => {
  assert.equal(resolvePrice([entry('expired', { effectiveTo: new Date('2026-05-01') })], input), null)
  assert.equal(resolvePrice([entry('large', { minimumQuantity: new Prisma.Decimal('12.001') })], input), null)
  for (const quantity of ['-1', '0', 'NaN', '1.0001']) assert.throws(() => resolvePrice([], { ...input, quantity }))
})

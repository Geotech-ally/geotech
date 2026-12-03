import { expect, it } from 'vitest'
import { formatPrice, lowestEntryPrice } from './money'
it('formats KES starting price', () => expect(formatPrice({starting_price:35000,pricing_type:'starting_from',currency:'KES'})).toBe('Starting from KSh 35,000'))
it('falls back to custom quote', () => expect(formatPrice({starting_price:null,pricing_type:'fixed',currency:'KES'})).toBe('Custom quote'))
it('shows the lowest fixed or starting price in a shared currency', () => {
  expect(lowestEntryPrice([
    { starting_price: 150000, pricing_type: 'starting_from', currency: 'KES' },
    { starting_price: 35000, pricing_type: 'fixed', currency: 'KES' },
    { starting_price: 10000, pricing_type: 'hourly', currency: 'KES' },
    { starting_price: null, pricing_type: 'custom_quote', currency: 'KES' },
  ])).toBe('KSh 35,000')
})
it('does not compare prices from different currencies', () => {
  expect(lowestEntryPrice([
    { starting_price: 35000, pricing_type: 'starting_from', currency: 'KES' },
    { starting_price: 500, pricing_type: 'fixed', currency: 'USD' },
  ])).toBeNull()
})

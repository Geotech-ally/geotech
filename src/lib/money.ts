export type PricingType = 'starting_from' | 'fixed' | 'hourly' | 'custom_quote'
export interface Service {
  id: string
  name: string
  slug: string
  short_description: string
  description: string
  category: string
  starting_price: number | null
  pricing_type: PricingType
  currency: string
  estimated_duration: string | null
  features: string[]
  is_featured: boolean
  is_active?: boolean
  display_order?: number
  icon?: string | null
  image_url?: string | null
}
export function formatPrice(s: Pick<Service,'starting_price'|'pricing_type'|'currency'>): string {
  if (s.pricing_type === 'custom_quote' || s.starting_price == null) return 'Custom quote'
  const amt = new Intl.NumberFormat('en-KE',{maximumFractionDigits:0}).format(s.starting_price)
  const cur = s.currency === 'KES' ? 'KSh' : s.currency
  return { starting_from:`Starting from ${cur} ${amt}`, fixed:`${cur} ${amt}`, hourly:`${cur} ${amt}/hour` }[s.pricing_type]
}

/** Lowest published entry price, for display like "KSh 35,000". Null unless every priced service shares one currency, so we never compare across currencies. */
export function lowestEntryPrice(list: Pick<Service,'starting_price'|'pricing_type'|'currency'>[]): string | null {
  const priced = list.filter(
    (s): s is Pick<Service, 'starting_price' | 'pricing_type' | 'currency'> & { starting_price: number } =>
      s.starting_price != null && s.starting_price > 0 && (s.pricing_type === 'starting_from' || s.pricing_type === 'fixed')
  )
  if (!priced.length || new Set(priced.map(s => s.currency)).size > 1) return null
  const min = Math.min(...priced.map(s => s.starting_price))
  const cur = priced[0].currency === 'KES' ? 'KSh' : priced[0].currency
  return `${cur} ${new Intl.NumberFormat('en-KE', { maximumFractionDigits: 0 }).format(min)}`
}

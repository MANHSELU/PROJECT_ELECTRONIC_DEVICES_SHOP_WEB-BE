export interface Tier {
  min_qty: number
  unit_price: number
}

export function getUnitPrice(basePrice: number, quantity: number, tiers: Tier[]): number {
  let result = basePrice
  let bestMinQty = 0
  for (const tier of tiers) {
    if (tier.min_qty <= quantity && tier.min_qty > bestMinQty) {
      bestMinQty = tier.min_qty
      result = tier.unit_price
    }
  }
  return result
}

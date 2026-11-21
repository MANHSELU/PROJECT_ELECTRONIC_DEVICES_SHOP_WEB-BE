import type { PriceTier } from '../types/product'

// Tìm bậc giá đang áp dụng cho số lượng (bậc có minQty lớn nhất mà <= số lượng)
export function findAppliedTier(tiers: PriceTier[], quantity: number): PriceTier | null {
  let result: PriceTier | null = null
  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i]
    if (tier.minQty <= quantity) {
      if (result === null || tier.minQty > result.minQty) {
        result = tier
      }
    }
  }
  return result
}

// Giá một sản phẩm theo số lượng; không có bậc nào thì dùng giá gốc
export function getAppliedPrice(basePrice: number, tiers: PriceTier[], quantity: number): number {
  const tier = findAppliedTier(tiers, quantity)
  if (tier === null) {
    return basePrice
  }
  return tier.unitPrice
}

// Bậc giá tiếp theo (minQty lớn hơn số lượng hiện tại, nhỏ nhất), hoặc null
export function findNextTier(tiers: PriceTier[], quantity: number): PriceTier | null {
  let result: PriceTier | null = null
  for (let i = 0; i < tiers.length; i++) {
    const tier = tiers[i]
    if (tier.minQty > quantity) {
      if (result === null || tier.minQty < result.minQty) {
        result = tier
      }
    }
  }
  return result
}

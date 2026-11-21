import type { PriceTier } from './product'

// Khớp CartItemDTO / CartDTO của backend
export interface CartItem {
  cartItemId: number
  productId: number
  name: string
  unitPrice: number
  thumbnail: string | null
  quantity: number
  lineTotal: number
  stockQuantity: number
  available: boolean
  minOrderQty: number
  priceTiers: PriceTier[]
}

export interface Cart {
  items: CartItem[]
  totalPrice: number
  totalItems: number
}

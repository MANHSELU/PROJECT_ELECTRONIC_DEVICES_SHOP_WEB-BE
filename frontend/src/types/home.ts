export type VoucherType = 'PERCENT' | 'FIXED'

export interface ActiveVoucher {
  code: string
  type: VoucherType
  value: number
  minOrderAmount: number | null
  maxDiscount: number | null
  endAt: string | null
}

export interface LatestReview {
  reviewId: number
  rating: number
  comment: string
  userName: string
  productId: number
  productName: string
  createdAt: string
}

import type { Row } from '../db.ts'

export function checkVoucherError(voucher: Row | null, subtotal: number, now: string): string | null {
  if (voucher === null || !voucher.is_active) {
    return 'Mã giảm giá không tồn tại'
  }
  if (voucher.start_at !== null && now < voucher.start_at) {
    return 'Mã giảm giá chưa đến thời gian sử dụng'
  }
  if (voucher.end_at !== null && now > voucher.end_at) {
    return 'Mã giảm giá đã hết hạn'
  }
  if (voucher.usage_limit !== null && voucher.used_count >= voucher.usage_limit) {
    return 'Mã giảm giá đã hết lượt sử dụng'
  }
  if (subtotal < voucher.min_order_amount) {
    return 'Đơn hàng chưa đạt giá trị tối thiểu ' + Math.trunc(voucher.min_order_amount) + 'đ để dùng mã'
  }
  return null
}

export function calculateDiscount(voucher: Row, subtotal: number): number {
  if (subtotal < voucher.min_order_amount) {
    return 0
  }
  let discount = voucher.discount_value
  if (voucher.type === 'PERCENT') {
    discount = Math.floor((subtotal * voucher.discount_value) / 100)
    if (voucher.max_discount !== null && discount > voucher.max_discount) {
      discount = voucher.max_discount
    }
  }
  return Math.min(discount, subtotal)
}

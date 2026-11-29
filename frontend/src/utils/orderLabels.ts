import type { OrderStatus, PaymentMethod, PaymentStatus } from '../types/order'

export function statusLabel(status: OrderStatus): string {
  if (status === 'PENDING') {
    return 'Chờ xác nhận'
  }
  if (status === 'WAITING_STOCK') {
    return 'Chờ hàng về'
  }
  if (status === 'WAITING_ASSEMBLY') {
    return 'Chờ lắp ráp'
  }
  if (status === 'ASSEMBLING') {
    return 'Đang lắp ráp'
  }
  if (status === 'READY') {
    return 'Sẵn sàng giao'
  }
  if (status === 'SHIPPING') {
    return 'Đang giao'
  }
  if (status === 'DELIVERED') {
    return 'Đã giao'
  }
  return 'Đã hủy'
}

export function paymentMethodLabel(method: PaymentMethod): string {
  if (method === 'COD') {
    return 'Thanh toán khi nhận hàng'
  }
  if (method === 'BANK_TRANSFER') {
    return 'Chuyển khoản ngân hàng'
  }
  if (method === 'CASH') {
    return 'Tiền mặt tại cửa hàng'
  }
  return 'VNPay'
}

export function paymentStatusLabel(status: PaymentStatus): string {
  if (status === 'PAID') {
    return 'Đã thanh toán'
  }
  if (status === 'FAILED') {
    return 'Thanh toán thất bại'
  }
  if (status === 'REFUNDED') {
    return 'Đã hoàn tiền'
  }
  return 'Chưa thanh toán'
}

// Hiển thị ngày giờ theo kiểu Việt Nam
export function formatDateTime(text: string): string {
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) {
    return text
  }
  return date.toLocaleString('vi-VN')
}

export function replaceStatusCodesWithLabels(text: string): string {
  const codes: OrderStatus[] = ['PENDING', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'ASSEMBLING', 'READY', 'SHIPPING', 'DELIVERED', 'CANCELLED']
  let result = text
  for (let i = 0; i < codes.length; i++) {
    result = result.split(codes[i]).join(statusLabel(codes[i]))
  }
  return result
}

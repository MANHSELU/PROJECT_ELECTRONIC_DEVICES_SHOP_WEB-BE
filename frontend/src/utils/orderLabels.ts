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

export function sourceLabel(source: string | null | undefined): string {
  if (source === 'STAFF') {
    return 'Tại quầy'
  }
  return 'Web'
}

export function fulfillmentLabel(fulfillment: string | null | undefined): string {
  if (fulfillment === 'RESERVED') {
    return 'Có sẵn'
  }
  if (fulfillment === 'TO_ORDER') {
    return 'Chờ hàng'
  }
  if (fulfillment === 'ARRIVED') {
    return 'Đã về'
  }
  return ''
}

export function fulfillmentClass(fulfillment: string | null | undefined): string {
  if (fulfillment === 'RESERVED') {
    return 'border-success text-success'
  }
  if (fulfillment === 'TO_ORDER') {
    return 'border-warning text-warning'
  }
  if (fulfillment === 'ARRIVED') {
    return 'border-info text-info'
  }
  return 'border-line-strong text-muted'
}

export function getOrderSteps(source: string | null | undefined, needsAssembly: boolean, pickupAtStore: boolean, history: { toStatus: OrderStatus }[]): OrderStatus[] {
  const steps: OrderStatus[] = []
  if (source !== 'STAFF') {
    steps.push('PENDING')
  }
  let hadWaitingStock = false
  for (let i = 0; i < history.length; i++) {
    if (history[i].toStatus === 'WAITING_STOCK') {
      hadWaitingStock = true
    }
  }
  if (hadWaitingStock) {
    steps.push('WAITING_STOCK')
  }
  if (needsAssembly) {
    steps.push('WAITING_ASSEMBLY')
    steps.push('ASSEMBLING')
  }
  steps.push('READY')
  if (!pickupAtStore) {
    steps.push('SHIPPING')
  }
  steps.push('DELIVERED')
  return steps
}

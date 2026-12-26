export type OrderStatus = 'PENDING' | 'WAITING_STOCK' | 'WAITING_ASSEMBLY' | 'ASSEMBLING' | 'READY' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED'

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['READY', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'CANCELLED'],
  WAITING_STOCK: ['WAITING_ASSEMBLY', 'READY', 'CANCELLED'],
  WAITING_ASSEMBLY: ['ASSEMBLING', 'CANCELLED'],
  ASSEMBLING: ['READY', 'WAITING_STOCK', 'CANCELLED'],
  READY: ['SHIPPING', 'DELIVERED', 'CANCELLED'],
  SHIPPING: ['DELIVERED', 'READY', 'CANCELLED'],
  DELIVERED: [],
  CANCELLED: [],
}

export function isValidTransition(from: OrderStatus | null, to: OrderStatus | null): boolean {
  if (from === null || to === null) {
    return false
  }
  return NEXT_STATUSES[from].includes(to)
}

export function isValidPhone(phone: string | null | undefined): boolean {
  if (phone === null || phone === undefined) {
    return false
  }
  return /^0[0-9]{9}$/.test(phone)
}

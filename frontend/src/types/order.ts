export type OrderStatus = 'PENDING' | 'WAITING_STOCK' | 'WAITING_ASSEMBLY' | 'ASSEMBLING' | 'READY' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED'
export type PaymentMethod = 'COD' | 'BANK_TRANSFER' | 'VNPAY' | 'CASH'
export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED'

export type OrderSource = 'WEB' | 'STAFF'

export interface OrderItem {
  orderDetailId?: number
  productId: number | null
  productName: string | null
  quantity: number
  price: number
  lineTotal: number
  lineType?: 'STOCK' | 'CUSTOM' | null
  fulfillment?: 'RESERVED' | 'TO_ORDER' | 'ARRIVED' | null
  name?: string | null
  spec?: string | null
  imageUrl?: string | null
}

export interface OrderHistory {
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  changedBy: string | null
  note: string | null
  changedAt: string
}

// Khớp OrderDTO của backend
export interface Order {
  orderId: number
  orderCode: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  receiverName: string
  receiverPhone: string
  shippingAddress: string
  shippingFee: number
  voucherCode?: string | null
  discountAmount?: number
  totalPrice: number
  trackingCode: string | null
  shippingUnit: string | null
  createdAt: string
  items: OrderItem[]
  history: OrderHistory[]
  source?: OrderSource | null
  depositAmount?: number | null
  remaining?: number | null
  needsAssembly?: boolean
  pickupAtStore?: boolean
}

export interface OrderSummary {
  orderId: number
  orderCode: string
  status: OrderStatus
  paymentMethod: PaymentMethod
  paymentStatus: PaymentStatus
  receiverName: string
  receiverPhone: string
  totalPrice: number
  createdAt: string
}

export interface OrderPage {
  items: OrderSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface PaymentInfo {
  bankName: string
  accountNumber: string
  accountOwner: string
  transferContent: string
  amount: number
  qrImageUrl: string
}

export interface CreateOrderRequest {
  receiverName: string
  receiverPhone: string
  shippingAddress: string
  paymentMethod: PaymentMethod
  voucherCode?: string
  addressId?: number
}

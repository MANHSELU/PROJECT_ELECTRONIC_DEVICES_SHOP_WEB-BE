export type CounterLineType = 'STOCK' | 'CUSTOM'

export type CounterPaymentMethod = 'CASH' | 'COD' | 'BANK_TRANSFER'

export type DepositMethod = 'CASH' | 'BANK_TRANSFER'

export interface CounterOrderRequest {
  quoteId: number
  shippingFee: number
  depositAmount: number
  depositMethod: DepositMethod
  needsAssembly: boolean
  paymentMethod: CounterPaymentMethod
  pickupAtStore: boolean
  shippingAddress: string
  note: string
}

export interface UpdateCounterOrderRequest {
  depositAmount?: number
  needsAssembly: boolean
  note: string
  shippingAddress: string
  paymentMethod: CounterPaymentMethod
  pickupAtStore: boolean
}

export interface CustomerLookup {
  id: number
  name: string
  email: string
  phone: string | null
}

export interface CounterFormLine {
  key: number
  lineType: CounterLineType
  productId: number | null
  sku: string
  name: string
  spec: string
  quantity: string
  unitPrice: string
  stockQuantity: number | null
  imageUrl: string | null
}

export type ReceiptType = 'DEPOSIT' | 'COLLECT' | 'REFUND'

export type ReceiptMethod = 'CASH' | 'BANK_TRANSFER'

export type ShiftStatus = 'OPEN' | 'CLOSED'

export interface PaymentReceipt {
  id: number
  code: string
  orderId: number
  orderCode: string
  customerName: string | null
  customerPhone: string | null
  type: ReceiptType
  method: ReceiptMethod
  amount: number
  note: string | null
  shiftId: number | null
  createdById: number | null
  createdByName: string | null
  createdAt: string
  cancelled: boolean
  cancelReason: string | null
  cancelledAt: string | null
  cancelledByName: string | null
}

export interface PaymentReceiptPage {
  items: PaymentReceipt[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  cashIn: number
  cashOut: number
  bankIn: number
  bankOut: number
  receiptCount: number
}

export interface ReceiptRequest {
  type: ReceiptType
  method: ReceiptMethod
  amount: number
  note: string
}

export interface CashShift {
  id: number
  staffId: number | null
  staffName: string | null
  openedAt: string
  openingCash: number
  closedAt: string | null
  countedCash: number | null
  expectedCash: number
  difference: number | null
  cashTotal: number
  cashRefundTotal: number
  bankTotal: number
  refundTotal: number
  receiptCount: number
  note: string | null
  status: ShiftStatus
  receipts: PaymentReceipt[] | null
}

export interface CashShiftPage {
  items: CashShift[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ReceiptFilter {
  from: string
  to: string
  method: string
  type: string
  staffId: string
  keyword: string
}

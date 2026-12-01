export type StockMovementType = 'RECEIPT' | 'SALE' | 'ORDER_CANCEL_RETURN' | 'DEFECT' | 'ADJUSTMENT' | 'RECEIPT_CANCEL' | 'WARRANTY_REPLACE'

export interface StockMovement {
  id: number
  type: StockMovementType
  quantityChange: number
  quantityAfter: number
  reason: string | null
  refType: string | null
  refId: number | null
  createdBy: string | null
  createdAt: string
}

export interface StockMovementPage {
  items: StockMovement[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface StockAdjustRequest {
  quantityChange: number
  reason: string
}

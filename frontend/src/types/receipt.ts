export type ReceiptStatus = 'DRAFT' | 'COMPLETED' | 'CANCELLED'

export interface StockReceiptLine {
  id: number
  productId: number | null
  sku: string | null
  name: string | null
  newProductName: string | null
  newProductSku: string | null
  newProductCategoryId: number | null
  plannedSalePrice: number | null
  quantity: number
  purchasePrice: number
  lineTotal: number
}

export interface StockReceipt {
  id: number
  receiptCode: string
  supplierId: number | null
  supplierName: string | null
  receivedDate: string | null
  note: string | null
  status: ReceiptStatus
  totalCost: number
  orderId: number | null
  orderCode: string | null
  createdBy: string | null
  createdAt: string
  completedAt: string | null
  cancelledAt: string | null
  lines: StockReceiptLine[]
}

export interface StockReceiptSummary {
  id: number
  receiptCode: string
  supplierId: number | null
  supplierName: string | null
  receivedDate: string | null
  status: ReceiptStatus
  totalCost: number
  orderCode: string | null
  createdBy: string | null
  createdAt: string
  completedAt: string | null
}

export interface StockReceiptPage {
  items: StockReceiptSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface StockReceiptLineRequest {
  productId: number | null
  newProductName: string | null
  newProductSku: string | null
  newProductCategoryId: number | null
  plannedSalePrice: number | null
  quantity: number
  purchasePrice: number
}

export interface StockReceiptRequest {
  supplierId: number | null
  receivedDate: string | null
  note: string
  lines: StockReceiptLineRequest[]
}

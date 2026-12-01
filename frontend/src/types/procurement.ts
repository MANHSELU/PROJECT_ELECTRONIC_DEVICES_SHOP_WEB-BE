export type ProcurementStatus = 'NEED_ORDER' | 'ASKED' | 'ORDERED' | 'ARRIVED' | 'CANCELLED'

export type EditableProcurementStatus = 'NEED_ORDER' | 'ASKED' | 'ORDERED'

export interface Procurement {
  id: number
  orderId: number
  orderCode: string
  orderStatus: string
  customerName: string | null
  orderDetailId: number | null
  lineType: 'STOCK' | 'CUSTOM' | null
  productId: number | null
  productSku: string | null
  name: string
  spec: string | null
  quantity: number
  supplierId: number | null
  supplierName: string | null
  purchasePrice: number | null
  status: ProcurementStatus
  expectedDate: string | null
  note: string | null
  updatedByName: string | null
  updatedAt: string | null
  createdAt: string
  receiptId: number | null
  receiptCode: string | null
}

export interface ProcurementPage {
  items: Procurement[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ProcurementUpdateRequest {
  supplierId?: number
  purchasePrice?: number
  status?: EditableProcurementStatus
  expectedDate?: string
  note?: string
}

export interface ProcurementRowForm {
  supplierId: string
  purchasePrice: string
  expectedDate: string
  status: string
  note: string
}

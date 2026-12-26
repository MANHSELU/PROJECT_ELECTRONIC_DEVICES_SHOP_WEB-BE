export type WarrantyStatus = 'RECEIVED' | 'CHECKING' | 'SENT_TO_VENDOR' | 'DONE' | 'RETURNED' | 'REJECTED'

export type WarrantyResolution = 'REPAIRED' | 'REPLACED_FROM_VENDOR' | 'REPLACED_FROM_STOCK' | 'REFUNDED'

export interface WarrantyLookupLine {
  orderId: number
  orderCode: string
  orderDetailId: number
  productId: number | null
  productName: string
  quantity: number
  soldAt: string | null
  warrantyMonths: number | null
  warrantyUntil: string | null
  inWarranty: boolean | null
  customerName: string
  customerPhone: string
}

export interface WarrantyHistory {
  fromStatus: WarrantyStatus | null
  toStatus: WarrantyStatus
  note: string | null
  changedBy: string | null
  changedAt: string
}

export interface WarrantySummary {
  id: number
  code: string
  productName: string
  serialNumber: string | null
  customerName: string
  customerPhone: string
  status: WarrantyStatus
  inWarranty: boolean | null
  supplierName: string | null
  expectedReturnDate: string | null
  overdue: boolean
  receivedAt: string
}

export interface WarrantyPage {
  items: WarrantySummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  statusCounts: Record<string, number>
}

export interface WarrantyTicket {
  id: number
  code: string
  orderId: number | null
  orderCode: string | null
  orderDetailId: number | null
  productId: number | null
  productName: string
  serialNumber: string | null
  customerName: string
  customerPhone: string
  issueDescription: string | null
  accessories: string | null
  physicalCondition: string | null
  inWarranty: boolean | null
  warrantyUntil: string | null
  warrantyOverridden: boolean | null
  overrideReason: string | null
  status: WarrantyStatus
  resolution: WarrantyResolution | null
  resolutionNote: string | null
  refundAmount: number | null
  rejectReason: string | null
  supplierId: number | null
  supplierName: string | null
  expectedReturnDate: string | null
  overdue: boolean
  createdBy: string | null
  receivedAt: string
  returnedAt: string | null
  updatedAt: string | null
  history: WarrantyHistory[]
}

export interface WarrantyRequest {
  orderDetailId: number | null
  productId: number | null
  productName: string
  serialNumber: string
  customerName: string
  customerPhone: string
  issueDescription: string
  accessories: string
  physicalCondition: string
  inWarranty: boolean | null
  overrideReason: string
}

export interface WarrantyStatusRequest {
  status: WarrantyStatus
  note: string
  supplierId: number | null
  expectedReturnDate: string | null
  resolution: WarrantyResolution | null
  refundAmount: number | null
  refundMethod: 'CASH' | 'BANK_TRANSFER' | null
}

export interface CustomerWarrantyStep {
  status: WarrantyStatus
  changedAt: string
}

export interface CustomerWarranty {
  id: number
  code: string
  productName: string
  serialNumber: string | null
  status: WarrantyStatus
  resolution: WarrantyResolution | null
  receivedAt: string
  returnedAt: string | null
  timeline: CustomerWarrantyStep[]
}

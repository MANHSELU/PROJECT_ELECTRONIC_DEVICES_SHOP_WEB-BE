export type QuoteStatus = 'DRAFT' | 'SENT' | 'ORDERED' | 'EXPIRED' | 'CANCELLED'

export type QuoteLineType = 'STOCK' | 'CUSTOM'

export type QuoteAvailability = 'IN_STOCK' | 'NEED_ORDER' | 'CUSTOM'

export interface QuoteLine {
  id: number
  lineType: QuoteLineType
  productId: number | null
  sku: string | null
  name: string
  spec: string | null
  quantity: number
  unitPrice: number
  lineTotal: number
  warrantyMonths: number | null
  note: string | null
  stockQuantity: number | null
  availability: QuoteAvailability
  imageUrl: string | null
}

export interface Quote {
  id: number
  quoteCode: string
  customerId: number | null
  customerName: string
  customerPhone: string | null
  customerNote: string | null
  status: QuoteStatus
  expired: boolean
  validUntil: string | null
  shareToken: string
  note: string | null
  subtotal: number
  createdBy: string | null
  createdAt: string
  updatedAt: string | null
  lines: QuoteLine[]
}

export interface QuoteSummary {
  id: number
  quoteCode: string
  customerName: string
  customerPhone: string | null
  status: QuoteStatus
  subtotal: number
  validUntil: string | null
  createdBy: string | null
  createdAt: string
}

export interface QuotePage {
  items: QuoteSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface QuoteLineRequest {
  lineType: QuoteLineType
  productId: number | null
  name: string
  spec: string
  quantity: number
  unitPrice: number | null
  warrantyMonths: number | null
  note: string
}

export interface QuoteRequest {
  customerId: number | null
  customerName: string
  customerPhone: string
  customerNote: string
  validUntil: string | null
  note: string
  lines: QuoteLineRequest[]
}

export interface QuoteFormLine {
  key: number
  lineType: QuoteLineType
  productId: number | null
  sku: string
  name: string
  spec: string
  quantity: string
  savedQuantity: string
  unitPrice: string
  basePrice: number | null
  warrantyMonths: string
  note: string
  stockQuantity: number | null
  imageUrl: string | null
}

export interface PublicQuoteLine {
  lineType: QuoteLineType
  productId: number | null
  name: string
  spec: string | null
  quantity: number
  unitPrice: number
  lineTotal: number
  warrantyMonths: number | null
  note: string | null
  availability: QuoteAvailability
  imageUrl: string | null
}

export interface PublicQuote {
  quoteCode: string
  customerName: string
  customerPhone: string | null
  customerNote: string | null
  status: QuoteStatus
  expired: boolean
  validUntil: string | null
  subtotal: number
  createdAt: string
  updatedAt: string | null
  lines: PublicQuoteLine[]
}

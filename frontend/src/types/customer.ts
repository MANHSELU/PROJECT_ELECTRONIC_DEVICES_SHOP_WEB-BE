export type CustomerSort = 'recent' | 'spent'

export interface CustomerProfileSummary {
  key: string
  name: string | null
  phone: string | null
  email: string | null
  hasAccount: boolean
  userId: number | null
  orderCount: number
  totalSpent: number
  lastOrderAt: string | null
  openQuoteCount: number
}

export interface CustomerProfilePage {
  items: CustomerProfileSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface CustomerStats {
  orderCount: number
  totalSpent: number
  averageOrderValue: number
  firstOrderAt: string | null
  lastOrderAt: string | null
  cancelledCount: number
}

export interface CustomerOrderItem {
  id: number
  code: string | null
  createdAt: string | null
  status: string
  source: string
  total: number
  remaining: number
}

export interface CustomerQuoteItem {
  id: number
  code: string
  createdAt: string | null
  status: string
  total: number
  validUntil: string | null
}

export interface CustomerNote {
  id: number
  customerKey: string
  content: string
  followUpDate: string | null
  done: boolean
  createdById: number | null
  createdByName: string | null
  createdByEmail: string | null
  createdAt: string
}

export interface CustomerProfileDetail {
  info: CustomerProfileSummary
  stats: CustomerStats
  orders: CustomerOrderItem[]
  quotes: CustomerQuoteItem[]
  notes: CustomerNote[]
}

export interface CustomerNoteRequest {
  content: string
  followUpDate: string | null
}

export interface CustomerFollowUp {
  type: 'NOTE' | 'QUOTE'
  customerKey: string | null
  customerName: string | null
  phone: string | null
  title: string
  dueDate: string
  link: string
}

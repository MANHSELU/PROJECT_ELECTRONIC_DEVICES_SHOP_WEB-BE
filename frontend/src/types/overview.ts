import type { RevenueByDay, TopProduct } from './admin'

export type OverviewPeriod = '7d' | '30d' | 'this_month' | 'last_month' | '1y' | '5y'

export interface OverviewKpis {
  revenue: number
  revenueOrders: number
  ordersCreated: number
  ordersDelivered: number
  quotesSent: number
  quotesOrdered: number
  conversionRate: number
  averageOrderValue: number
}

export interface FollowUpQuote {
  id: number
  quoteCode: string
  customerName: string | null
  customerPhone: string | null
  subtotal: number
  validUntil: string | null
  createdAt: string | null
  createdByName: string | null
}

export interface StaffOption {
  id: number
  name: string
  role: string
}

export interface SaleOverview {
  period: OverviewPeriod
  fromDate: string
  toDate: string
  previousFromDate: string
  previousToDate: string
  allStaff: boolean
  staffId: number | null
  staffName: string | null
  kpis: OverviewKpis
  previousKpis: OverviewKpis
  revenueByDay: RevenueByDay[]
  ordersByStatus: Record<string, number>
  topProducts: TopProduct[]
  quotesByStatus: Record<string, number>
  followUpQuotes: FollowUpQuote[]
  staffOptions: StaffOption[]
}

import type { Row } from '../db.ts'

export function isRevenueOrder(order: Row): boolean {
  if (order.payment_status === 'PAID') {
    return true
  }
  const payOnDelivery = order.payment_method === 'COD' || order.payment_method === 'CASH'
  return payOnDelivery && order.status === 'DELIVERED'
}

export function getShownQuoteStatus(quote: Row, nowText: string): string {
  if (quote.status === 'SENT' && quote.valid_until !== null && quote.valid_until < nowText) {
    return 'EXPIRED'
  }
  return quote.status
}

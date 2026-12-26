import type { Row } from '../db.ts'
import { addDays, toDateText } from './dates.ts'

export function buildRevenueByDay(orders: Row[], startDate: Date, days: number) {
  const result = []
  const rowsByDate = new Map<string, { date: string; revenue: number; orderCount: number }>()
  for (let i = 0; i < days; i++) {
    const row = { date: toDateText(addDays(startDate, i)), revenue: 0, orderCount: 0 }
    result.push(row)
    rowsByDate.set(row.date, row)
  }
  for (const order of orders) {
    const row = rowsByDate.get(order.created_at.substring(0, 10))
    if (row !== undefined) {
      row.revenue += order.total_price ?? 0
      row.orderCount++
    }
  }
  return result
}

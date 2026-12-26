import { findAll, findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addDays, addMonths, now, toDateText } from '../utils/dates.ts'
import { getShownQuoteStatus, isRevenueOrder } from '../utils/revenue.ts'
import { buildRevenueByDay } from '../utils/revenueByDay.ts'
import { timeText } from '../utils/timeText.ts'
import { findTopProducts, ORDER_STATUSES } from './dashboardService.ts'

const PERIODS = ['7d', '30d', 'this_month', 'last_month', '1y', '5y']
const QUOTE_STATUSES = ['DRAFT', 'SENT', 'ORDERED', 'EXPIRED', 'CANCELLED']
const FOLLOW_UP_LIMIT = 10
const DAY_MILLISECONDS = 24 * 60 * 60 * 1000

function getFirstDayOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function getPeriodStart(period: string, today: Date): Date {
  if (period === '7d') {
    return addDays(today, -6)
  }
  if (period === '30d') {
    return addDays(today, -29)
  }
  if (period === '1y') {
    return addDays(today, -364)
  }
  if (period === '5y') {
    return addDays(today, -1824)
  }
  if (period === 'this_month') {
    return getFirstDayOfMonth(today)
  }
  return addMonths(getFirstDayOfMonth(today), -1)
}

function getPeriodEnd(period: string, today: Date): Date {
  if (period === 'last_month') {
    return getFirstDayOfMonth(today)
  }
  return addDays(today, 1)
}

async function findStaffToShow(actor: Row, staffId: number | null): Promise<Row | null> {
  if (actor.role !== 'ADMIN') {
    return actor
  }
  if (staffId === null) {
    return null
  }
  const staff = await findOne('SELECT user_id, user_name FROM users WHERE user_id = ?', [staffId])
  if (staff === null) {
    throw new AppException('OVERVIEW_STAFF_NOT_FOUND')
  }
  return staff
}

async function findInRange(table: 'orders' | 'quote', from: Date, to: Date, staffId: number | null): Promise<Row[]> {
  let sql = 'SELECT * FROM ?? WHERE created_at >= ? AND created_at < ?'
  const params: any[] = [table, toDateText(from) + 'T00:00:00', toDateText(to) + 'T00:00:00']
  if (staffId !== null) {
    sql += ' AND created_by = ?'
    params.push(staffId)
  }
  return await findAll(sql, params)
}

function buildKpis(orders: Row[], quotes: Row[]) {
  const kpi = {
    revenue: 0,
    revenueOrders: 0,
    ordersCreated: 0,
    ordersDelivered: 0,
    quotesSent: 0,
    quotesOrdered: 0,
    conversionRate: 0,
    averageOrderValue: 0,
  }
  for (const order of orders) {
    if (order.status !== 'CANCELLED') {
      kpi.ordersCreated++
    }
    if (order.status === 'DELIVERED') {
      kpi.ordersDelivered++
    }
    if (isRevenueOrder(order)) {
      kpi.revenue += order.total_price ?? 0
      kpi.revenueOrders++
    }
  }
  for (const quote of quotes) {
    if (quote.status === 'SENT' || quote.status === 'ORDERED' || quote.status === 'EXPIRED') {
      kpi.quotesSent++
    }
    if (quote.status === 'ORDERED') {
      kpi.quotesOrdered++
    }
  }
  if (kpi.revenueOrders > 0) {
    kpi.averageOrderValue = Math.round(kpi.revenue / kpi.revenueOrders)
  }
  if (kpi.quotesSent > 0) {
    const rate = (kpi.quotesOrdered * 100) / kpi.quotesSent
    kpi.conversionRate = Math.round(rate * 10) / 10
  }
  return kpi
}

function countByStatus(allStatuses: string[], statuses: string[]) {
  const result: Record<string, number> = {}
  for (const status of allStatuses) {
    result[status] = 0
  }
  for (const status of statuses) {
    result[status]++
  }
  return result
}

async function findFollowUpQuotes(staffId: number | null) {
  let sql = `SELECT q.*, u.user_name AS creator_name FROM quote q LEFT JOIN users u ON u.user_id = q.created_by
    WHERE q.status = 'SENT' AND (q.valid_until IS NULL OR q.valid_until >= ?)`
  const params: any[] = [now()]
  if (staffId !== null) {
    sql += ' AND q.created_by = ?'
    params.push(staffId)
  }
  sql += ' ORDER BY q.valid_until IS NULL, q.valid_until ASC, q.quote_id ASC LIMIT ?'
  params.push(FOLLOW_UP_LIMIT)
  const quotes = await findAll(sql, params)
  return quotes.map((quote) => ({
    id: quote.quote_id,
    quoteCode: quote.quote_code,
    customerName: quote.customer_name,
    customerPhone: quote.customer_phone,
    subtotal: quote.subtotal,
    validUntil: timeText(quote.valid_until),
    createdAt: timeText(quote.created_at),
    createdByName: quote.creator_name,
  }))
}

async function findStaffOptions(actor: Row) {
  if (actor.role !== 'ADMIN') {
    return []
  }
  const staffList = await findAll("SELECT user_id, user_name, role FROM users WHERE role IN ('ADMIN', 'SALE') ORDER BY user_id ASC")
  return staffList.map((staff) => ({ id: staff.user_id, name: staff.user_name, role: staff.role }))
}

export async function getOverview(actor: Row, period: string, staffId: number | null) {
  if (!PERIODS.includes(period)) {
    throw new AppException('OVERVIEW_PERIOD_INVALID')
  }
  const staff = await findStaffToShow(actor, staffId)
  const scopeId: number | null = staff === null ? null : staff.user_id
  const time = new Date()
  const today = new Date(time.getFullYear(), time.getMonth(), time.getDate())
  const startDate = getPeriodStart(period, today)
  const endDate = getPeriodEnd(period, today)
  const periodDays = Math.round((endDate.getTime() - startDate.getTime()) / DAY_MILLISECONDS)
  const previousStartDate = addDays(startDate, -periodDays)
  const orders = await findInRange('orders', startDate, endDate, scopeId)
  const previousOrders = await findInRange('orders', previousStartDate, startDate, scopeId)
  const quotes = await findInRange('quote', startDate, endDate, scopeId)
  const previousQuotes = await findInRange('quote', previousStartDate, startDate, scopeId)
  const nowText = now()
  const orderStatuses = orders.map((order) => order.status)
  const quoteStatuses = quotes.map((quote) => getShownQuoteStatus(quote, nowText))
  return {
    period: period,
    fromDate: toDateText(startDate),
    toDate: toDateText(addDays(endDate, -1)),
    previousFromDate: toDateText(previousStartDate),
    previousToDate: toDateText(addDays(startDate, -1)),
    allStaff: staff === null,
    staffId: scopeId,
    staffName: staff === null ? null : staff.user_name,
    kpis: buildKpis(orders, quotes),
    previousKpis: buildKpis(previousOrders, previousQuotes),
    revenueByDay: buildRevenueByDay(orders.filter(isRevenueOrder), startDate, periodDays),
    ordersByStatus: countByStatus(ORDER_STATUSES, orderStatuses),
    topProducts: await findTopProducts(toDateText(startDate) + 'T00:00:00', toDateText(endDate) + 'T00:00:00', scopeId),
    quotesByStatus: countByStatus(QUOTE_STATUSES, quoteStatuses),
    followUpQuotes: await findFollowUpQuotes(scopeId),
    staffOptions: await findStaffOptions(actor),
  }
}

import { findAll, findOne } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addDays, toDateText } from '../utils/dates.ts'
import { buildRevenueByDay } from '../utils/revenueByDay.ts'
import { getLowStockThreshold } from './settingsService.ts'

export const ORDER_STATUSES = ['PENDING', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'ASSEMBLING', 'READY', 'SHIPPING', 'DELIVERED', 'CANCELLED']

const MAX_DAYS = 1825
const LOW_STOCK_LIMIT = 12
const TOP_PRODUCT_LIMIT = 5
const REVENUE_CONDITION = "(payment_status = 'PAID' OR (payment_method IN ('COD', 'CASH') AND status = 'DELIVERED'))"

export async function findTopProducts(from: string, to: string, staffId: number | null) {
  let sql = `SELECT p.product_id, p.product_name, p.sku, SUM(d.quantity) AS sold, SUM(d.quantity * d.price) AS revenue
    FROM order_detail d
    JOIN orders o ON o.order_id = d.order_id
    JOIN products p ON p.product_id = d.product_id
    WHERE o.created_at >= ? AND o.created_at < ? AND o.status <> 'CANCELLED'`
  const params: any[] = [from, to]
  if (staffId !== null) {
    sql += ' AND o.created_by = ?'
    params.push(staffId)
  }
  sql += ' GROUP BY p.product_id, p.product_name, p.sku ORDER BY SUM(d.quantity) DESC LIMIT ?'
  params.push(TOP_PRODUCT_LIMIT)
  const rows = await findAll(sql, params)
  return rows.map((row) => ({
    productId: row.product_id,
    name: row.product_name,
    sku: row.sku,
    soldQuantity: row.sold,
    revenue: row.revenue,
  }))
}

async function countOrdersByStatus() {
  const result: Record<string, number> = {}
  for (const status of ORDER_STATUSES) {
    result[status] = 0
  }
  const rows = await findAll('SELECT status, COUNT(*) AS total FROM orders GROUP BY status')
  for (const row of rows) {
    result[row.status] = row.total
  }
  return result
}

async function buildTotals(from: string) {
  const revenue = await findOne('SELECT SUM(total_price) AS total FROM orders WHERE ' + REVENUE_CONDITION)
  const orders = await findOne('SELECT COUNT(*) AS total FROM orders')
  const customers = await findOne("SELECT COUNT(*) AS total FROM users WHERE role = 'MEMBER'")
  const newCustomers = await findOne("SELECT COUNT(*) AS total FROM users WHERE role = 'MEMBER' AND token_created_at >= ?", [from])
  return {
    totalRevenue: revenue?.total ?? 0,
    totalOrders: orders?.total ?? 0,
    totalCustomers: customers?.total ?? 0,
    newCustomersInRange: newCustomers?.total ?? 0,
  }
}

async function findLowStockProducts() {
  const threshold = await getLowStockThreshold()
  const products = await findAll(
    'SELECT product_id, product_name, sku, quantity FROM products WHERE is_active = true AND quantity <= ? ORDER BY quantity ASC LIMIT ?',
    [threshold, LOW_STOCK_LIMIT],
  )
  return products.map((product) => ({
    productId: product.product_id,
    name: product.product_name,
    sku: product.sku,
    quantity: product.quantity,
  }))
}

export async function getDashboard(days: number) {
  if (days < 1 || days > MAX_DAYS) {
    throw new AppException('INVALID_DASHBOARD_DAYS')
  }
  const startDate = addDays(new Date(), 1 - days)
  const from = toDateText(startDate) + 'T00:00:00'
  const to = toDateText(addDays(new Date(), 1)) + 'T00:00:00'
  const revenueOrders = await findAll('SELECT created_at, total_price FROM orders WHERE created_at >= ? AND created_at < ? AND ' + REVENUE_CONDITION, [
    from,
    to,
  ])
  return {
    revenueByDay: buildRevenueByDay(revenueOrders, startDate, days),
    ordersByStatus: await countOrdersByStatus(),
    totals: await buildTotals(from),
    topProducts: await findTopProducts(from, to, null),
    lowStockProducts: await findLowStockProducts(),
  }
}

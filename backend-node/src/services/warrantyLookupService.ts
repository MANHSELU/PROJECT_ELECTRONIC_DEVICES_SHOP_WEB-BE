import { findAll, findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addMonths, now, toDateTimeText } from '../utils/dates.ts'
import { isBlank } from '../utils/inputRules.ts'
import { normalizePhone } from '../utils/phone.ts'
import { timeText } from '../utils/timeText.ts'

const MIN_PHONE_DIGITS = 9
const SECONDS_LENGTH = 19

const ORDER_SQL = `SELECT o.order_id, o.order_code, o.status, o.customer_name, o.customer_phone, o.receiver_name, o.receiver_phone,
  o.created_at, o.order_date, o.user_id, u.user_name, u.phone AS user_phone
  FROM orders o LEFT JOIN users u ON u.user_id = o.user_id`

const DETAIL_SQL = `SELECT d.*, p.product_name, p.warranty_months AS product_warranty_months
  FROM order_detail d LEFT JOIN products p ON p.product_id = d.product_id`

function getOrderPhone(order: Row): string {
  let phone = normalizePhone(order.customer_phone)
  if (phone === '') {
    phone = normalizePhone(order.receiver_phone)
  }
  if (phone === '') {
    phone = normalizePhone(order.user_phone)
  }
  return phone
}

function getOrderCustomerName(order: Row): string | null {
  if (!isBlank(order.customer_name)) {
    return order.customer_name
  }
  if (!isBlank(order.receiver_name)) {
    return order.receiver_name
  }
  if (order.user_id !== null) {
    return order.user_name
  }
  return ''
}

function getLineName(detail: Row): string | null {
  if (!isBlank(detail.name)) {
    return detail.name
  }
  if (detail.product_id !== null) {
    return detail.product_name
  }
  return ''
}

async function findSoldAt(order: Row): Promise<string | null> {
  const history = await findOne("SELECT MAX(changed_at) AS delivered_at FROM order_status_history WHERE order_id = ? AND to_status = 'DELIVERED'", [
    order.order_id,
  ])
  if (history !== null && history.delivered_at !== null) {
    return history.delivered_at
  }
  return order.created_at ?? order.order_date
}

function calcWarrantyUntil(soldAt: string | null, warrantyMonths: number | null): string | null {
  if (soldAt === null || warrantyMonths === null) {
    return null
  }
  const seconds = soldAt.substring(0, SECONDS_LENGTH)
  const fraction = soldAt.substring(SECONDS_LENGTH)
  const until = addMonths(new Date(seconds), warrantyMonths)
  return toDateTimeText(until).substring(0, SECONDS_LENGTH) + fraction
}

async function buildLine(order: Row, detail: Row) {
  const soldAt = await findSoldAt(order)
  const warrantyMonths: number | null = detail.warranty_months ?? detail.product_warranty_months
  const warrantyUntil = calcWarrantyUntil(soldAt, warrantyMonths)
  let inWarranty: boolean | null = null
  if (warrantyUntil !== null) {
    inWarranty = now() <= warrantyUntil
  }
  return {
    orderId: order.order_id as number,
    orderCode: order.order_code as string | null,
    orderDetailId: detail.order_detail_id as number,
    productId: detail.product_id as number | null,
    productName: getLineName(detail),
    quantity: detail.quantity as number,
    soldAt: timeText(soldAt),
    warrantyMonths: warrantyMonths,
    warrantyUntil: timeText(warrantyUntil),
    inWarranty: inWarranty,
    customerName: getOrderCustomerName(order),
    customerPhone: getOrderPhone(order),
  }
}

async function findOrders(keyword: string): Promise<Row[]> {
  const orders = await findAll(ORDER_SQL + ' WHERE upper(o.order_code) = upper(?)', [keyword])
  if (orders.length > 0) {
    return orders
  }
  const phone = normalizePhone(keyword)
  if (phone.length < MIN_PHONE_DIGITS) {
    return []
  }
  const deliveredOrders = await findAll(ORDER_SQL + " WHERE o.status = 'DELIVERED' ORDER BY o.order_id DESC")
  return deliveredOrders.filter((order) => getOrderPhone(order) === phone)
}

export async function lookupWarranty(keyword: string | null) {
  if (keyword === null || isBlank(keyword)) {
    throw new AppException('WARRANTY_KEYWORD_REQUIRED')
  }
  const orders = await findOrders(keyword.trim())
  const lines = []
  for (const order of orders) {
    if (order.status !== 'DELIVERED') {
      continue
    }
    const details = await findAll(DETAIL_SQL + ' WHERE d.order_id = ? ORDER BY d.order_detail_id ASC', [order.order_id])
    for (const detail of details) {
      lines.push(await buildLine(order, detail))
    }
  }
  return lines
}

export async function findDeliveredLine(orderDetailId: number) {
  const detail = await findOne(DETAIL_SQL + ' WHERE d.order_detail_id = ?', [orderDetailId])
  if (detail === null || detail.order_id === null) {
    throw new AppException('WARRANTY_ORDER_LINE_INVALID')
  }
  const order = await findOne(ORDER_SQL + ' WHERE o.order_id = ?', [detail.order_id])
  if (order === null || order.status !== 'DELIVERED') {
    throw new AppException('WARRANTY_ORDER_LINE_INVALID')
  }
  return await buildLine(order, detail)
}

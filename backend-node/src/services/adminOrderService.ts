import { execute, findAll, findOne, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addDays, toDateText } from '../utils/dates.ts'
import { isBlank, MAX_LINE_TEXT, optionalText } from '../utils/inputRules.ts'
import { NEED_REFUND_SQL } from '../utils/orderSql.ts'
import { isValidTransition } from '../utils/orderStatusRules.ts'
import type { OrderStatus } from '../utils/orderStatusRules.ts'
import { toPage } from '../utils/page.ts'
import { cancelOrder, writeHistory } from './orderCancelService.ts'
import { sendStatusChanged } from './orderEmailService.ts'
import { loadOrderDTO, toOrderSummaryDTO } from './orderMapper.ts'
import { fixPage, fixSize } from './orderService.ts'
import { collectRemaining } from './paymentReceiptService.ts'
import type { ReceiptMethod } from './paymentReceiptService.ts'

export interface OrderFilter {
  status: OrderStatus | null
  keyword: string | null
  fromDate: string | null
  toDate: string | null
  needRefund: boolean
  source: 'WEB' | 'STAFF' | null
}

export interface UpdateStatusRequest {
  status: OrderStatus | null
  trackingCode: string | null
  shippingUnit: string | null
  note: string | null
}

export interface UpdatePaymentRequest {
  paymentStatus: 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED' | null
  method: ReceiptMethod | null
  note: string | null
}

export async function searchOrders(filter: OrderFilter, page: number, size: number) {
  let where = ' WHERE 1 = 1'
  const params: unknown[] = []
  if (filter.status !== null) {
    where += ' AND status = ?'
    params.push(filter.status)
  }
  if (filter.keyword !== null && !isBlank(filter.keyword)) {
    const like = '%' + filter.keyword.trim() + '%'
    where += ' AND (order_code LIKE ? OR receiver_phone LIKE ?)'
    params.push(like, like)
  }
  if (filter.fromDate !== null) {
    where += ' AND created_at >= ?'
    params.push(filter.fromDate)
  }
  if (filter.toDate !== null) {
    where += ' AND created_at < ?'
    params.push(toDateText(addDays(new Date(filter.toDate + 'T00:00:00'), 1)))
  }
  if (filter.source === 'STAFF') {
    where += " AND source = 'STAFF'"
  }
  if (filter.source === 'WEB') {
    where += " AND (source IS NULL OR source <> 'STAFF')"
  }
  if (filter.needRefund) {
    where += ' AND ' + NEED_REFUND_SQL
  }
  const pageNumber = fixPage(page)
  const pageSize = fixSize(size)
  const orders = await findAll('SELECT * FROM orders' + where + ' ORDER BY order_id DESC LIMIT ? OFFSET ?', [...params, pageSize, pageNumber * pageSize])
  const count = await findOne('SELECT COUNT(*) AS total FROM orders' + where, params)
  return toPage(orders.map(toOrderSummaryDTO), pageNumber, pageSize, count!.total)
}

export async function getOrder(orderId: number) {
  return await loadOrderDTO(orderId)
}

export async function updateStatus(orderId: number, request: UpdateStatusRequest, actor: Row) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOrder(orderId)
    const isAdmin = actor.role === 'ADMIN'
    if (isAdmin && request.status !== 'CANCELLED') {
      throw new AppException('ORDER_STATUS_CANCEL_ONLY')
    }
    if (request.status === null || !isValidTransition(order.status, request.status)) {
      throw new AppException('INVALID_ORDER_STATUS')
    }
    const note = optionalText(request.note, 'Ghi chú', MAX_LINE_TEXT)
    const failedDelivery = order.status === 'SHIPPING' && request.status !== 'DELIVERED'
    if (failedDelivery && note === null) {
      throw new AppException('ORDER_RETURN_NOTE_REQUIRED')
    }
    if (failedDelivery) {
      await execute('UPDATE orders SET tracking_code = NULL WHERE order_id = ?', [orderId])
    } else if (!isAdmin) {
      await saveShippingInfo(orderId, request)
    }
    if (request.status === 'CANCELLED') {
      await cancelOrder(orderId, actor.email, note)
    } else {
      await execute('UPDATE orders SET status = ? WHERE order_id = ?', [request.status, orderId])
      await writeHistory(orderId, order.status, request.status, actor.email, note)
      await sendStatusChanged(orderId, note)
    }
    return await loadOrderDTO(orderId)
  })
}

export async function updatePayment(orderId: number, request: UpdatePaymentRequest, actorEmail: string) {
  return await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOrder(orderId)
    if (request.paymentStatus === null) {
      throw new AppException('INVALID_PAYMENT_STATUS')
    }
    if (order.status === 'CANCELLED' && request.paymentStatus === 'PAID') {
      throw new AppException('INVALID_PAYMENT_STATUS')
    }
    if (request.paymentStatus === 'PAID' && order.payment_status !== 'PAID' && order.payment_method !== 'VNPAY') {
      await collectRemaining(orderId, request.method, request.note, actorEmail)
    }
    await execute('UPDATE orders SET payment_status = ? WHERE order_id = ?', [request.paymentStatus, orderId])
    return await loadOrderDTO(orderId)
  })
}

async function saveShippingInfo(orderId: number, request: UpdateStatusRequest): Promise<void> {
  if (request.trackingCode !== null && !isBlank(request.trackingCode)) {
    await execute('UPDATE orders SET tracking_code = ? WHERE order_id = ?', [request.trackingCode.trim(), orderId])
  }
  if (request.shippingUnit !== null && !isBlank(request.shippingUnit)) {
    await execute('UPDATE orders SET shipping_unit = ? WHERE order_id = ?', [request.shippingUnit.trim(), orderId])
  }
}

async function findOrder(orderId: number): Promise<Row> {
  const order = await findOne('SELECT * FROM orders WHERE order_id = ?', [orderId])
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  return order
}

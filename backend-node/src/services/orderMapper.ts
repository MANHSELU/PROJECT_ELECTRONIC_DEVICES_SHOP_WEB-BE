import { findAll, findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { lineName } from '../utils/orderEmailTemplate.ts'
import { getFirstImageUrl } from './imageService.ts'

export async function findOrderLines(orderId: number): Promise<Row[]> {
  return await findAll(
    'SELECT d.*, p.product_name FROM order_detail d LEFT JOIN products p ON p.product_id = d.product_id WHERE d.order_id = ? ORDER BY d.order_detail_id ASC',
    [orderId],
  )
}

function calculatePaidAmount(order: Row): number {
  const noPaidAmount = order.paid_amount === null || order.paid_amount === 0
  if (order.total_price !== null && order.payment_status === 'PAID' && noPaidAmount) {
    return order.total_price
  }
  return order.paid_amount ?? order.deposit_amount ?? 0
}

function calculateRefundDue(order: Row): number {
  if (order.status !== 'CANCELLED' || order.payment_status === 'REFUNDED') {
    return 0
  }
  return calculatePaidAmount(order)
}

function calculateRemaining(order: Row): number {
  if (order.payment_status === 'PAID' || order.total_price === null) {
    return 0
  }
  return Math.max(order.total_price - calculatePaidAmount(order), 0)
}

async function toDetailDTO(line: Row) {
  const name = lineName(line)
  return {
    orderDetailId: line.order_detail_id,
    productId: line.product_id,
    productName: name,
    quantity: line.quantity,
    price: line.price,
    lineTotal: line.price * line.quantity,
    lineType: line.line_type,
    fulfillment: line.fulfillment,
    name: name,
    spec: line.spec,
    imageUrl: await getFirstImageUrl(line.product_id),
  }
}

function toHistoryDTO(history: Row) {
  return {
    fromStatus: history.from_status,
    toStatus: history.to_status,
    changedBy: history.changed_by,
    note: history.note,
    changedAt: history.changed_at,
  }
}

export async function loadOrderDTO(orderId: number): Promise<any> {
  const order = await findOne(
    'SELECT o.*, q.quote_code, c.user_name AS created_by_name, t.user_name AS technician_name FROM orders o' +
      ' LEFT JOIN quote q ON q.quote_id = o.quote_id' +
      ' LEFT JOIN users c ON c.user_id = o.created_by' +
      ' LEFT JOIN users t ON t.user_id = o.assigned_technician_id' +
      ' WHERE o.order_id = ?',
    [orderId],
  )
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  const items = []
  for (const line of await findOrderLines(orderId)) {
    items.push(await toDetailDTO(line))
  }
  const history = await findAll('SELECT * FROM order_status_history WHERE order_id = ? ORDER BY changed_at ASC, history_id ASC', [orderId])
  return {
    refundDue: calculateRefundDue(order),
    orderId: order.order_id,
    orderCode: order.order_code,
    status: order.status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    receiverName: order.receiver_name,
    receiverPhone: order.receiver_phone,
    shippingAddress: order.shipping_address,
    shippingFee: order.shipping_fee,
    totalPrice: order.total_price,
    voucherCode: order.voucher_code,
    discountAmount: order.discount_amount ?? 0,
    trackingCode: order.tracking_code,
    shippingUnit: order.shipping_unit,
    createdAt: order.created_at,
    items: items,
    history: history.map(toHistoryDTO),
    source: order.source,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    depositAmount: order.deposit_amount ?? 0,
    remaining: calculateRemaining(order),
    paidAmount: calculatePaidAmount(order),
    needsAssembly: order.needs_assembly ?? false,
    pickupAtStore: order.pickup_at_store ?? false,
    note: order.order_note,
    quoteId: order.quote_id,
    quoteCode: order.quote_code,
    createdByName: order.created_by_name,
    assignedTechnicianId: order.assigned_technician_id,
    assignedTechnicianName: order.technician_name,
    assemblyNote: order.assembly_note,
    assemblyStartedAt: order.assembly_started_at,
    assemblyFinishedAt: order.assembly_finished_at,
  }
}

export function toOrderSummaryDTO(order: Row): any {
  return {
    refundDue: calculateRefundDue(order),
    orderId: order.order_id,
    orderCode: order.order_code,
    status: order.status,
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    receiverName: order.receiver_name,
    receiverPhone: order.receiver_phone,
    totalPrice: order.total_price,
    createdAt: order.created_at,
    source: order.source,
    customerName: order.customer_name,
    customerPhone: order.customer_phone,
    needsAssembly: order.needs_assembly ?? false,
  }
}

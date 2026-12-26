import { findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { now } from '../utils/dates.ts'

export type Fulfillment = 'RESERVED' | 'TO_ORDER' | 'ARRIVED'

export async function copyLine(orderId: number, source: Row, quantity: number, price: number, fulfillment: Fulfillment): Promise<Row> {
  const id = await insert('order_detail', {
    order_id: orderId,
    product_id: source.product_id,
    line_type: source.line_type,
    name: source.name,
    spec: source.spec,
    price: price,
    warranty_months: source.warranty_months,
    quantity: quantity,
    fulfillment: fulfillment,
  })
  return (await findOne('SELECT * FROM order_detail WHERE order_detail_id = ?', [id])) as Row
}

export async function createProcurement(orderId: number, line: Row, note: string | null): Promise<void> {
  const time = now()
  await insert('procurement_item', {
    order_id: orderId,
    order_detail_id: line.order_detail_id,
    product_id: line.product_id,
    name: line.name,
    quantity: line.quantity,
    status: 'NEED_ORDER',
    note: note,
    created_at: time,
    updated_at: time,
  })
}

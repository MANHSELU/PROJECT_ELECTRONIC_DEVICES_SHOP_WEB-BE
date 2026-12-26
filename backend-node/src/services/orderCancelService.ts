import { execute, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { sendStatusChanged } from './orderEmailService.ts'
import { findOrderLines } from './orderMapper.ts'
import { increase } from './stockLedgerService.ts'
import { decreaseUsedCount } from './voucherService.ts'

const OPEN_PROCUREMENT_STATUSES = ['NEED_ORDER', 'ASKED', 'ORDERED']

export async function cancelOrder(orderId: number, changedBy: string | null, note: string | null): Promise<void> {
  await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOne('SELECT * FROM orders WHERE order_id = ?', [orderId])
    if (order === null) {
      throw new AppException('ORDER_NOT_FOUND')
    }
    if (order.status === 'CANCELLED') {
      return
    }
    await restoreStock(order, changedBy)
    await cancelOpenProcurements(orderId, changedBy)
    if (order.voucher_code !== null) {
      await decreaseUsedCount(order.voucher_code)
    }
    await execute("UPDATE orders SET status = 'CANCELLED' WHERE order_id = ?", [orderId])
    await writeHistory(orderId, order.status, 'CANCELLED', changedBy, note)
    await sendStatusChanged(orderId, note)
  })
}

export async function writeHistory(orderId: number, from: string | null, to: string, changedBy: string | null, note: string | null): Promise<void> {
  await insert('order_status_history', {
    order_id: orderId,
    from_status: from,
    to_status: to,
    changed_by: changedBy,
    note: note,
    changed_at: now(),
  })
}

async function restoreStock(order: Row, changedBy: string | null): Promise<void> {
  for (const line of await findOrderLines(order.order_id)) {
    if (line.product_id === null || line.line_type === 'CUSTOM' || line.fulfillment === 'TO_ORDER') {
      continue
    }
    await increase(line.product_id, line.quantity, 'ORDER_CANCEL_RETURN', 'ORDER', order.order_id, changedBy, 'Hủy đơn ' + order.order_code)
  }
}

async function cancelOpenProcurements(orderId: number, changedBy: string | null): Promise<void> {
  const data: Row = { status: 'CANCELLED', updated_at: now() }
  if (changedBy !== null) {
    const user = await findOne('SELECT user_id FROM users WHERE email = ?', [changedBy])
    data.updated_by = user === null ? null : user.user_id
  }
  await execute('UPDATE procurement_item SET ? WHERE order_id = ? AND status IN (?)', [data, orderId, OPEN_PROCUREMENT_STATUSES])
}

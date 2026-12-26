import { execute, findAll, findOne, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import type { ErrorName } from '../errors/errorCodes.ts'
import { now } from '../utils/dates.ts'
import { isBlank, MAX_NOTE, optionalText, requireMoney } from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'
import { writeHistory } from './orderCancelService.ts'
import { sendStatusChanged } from './orderEmailService.ts'
import { decrease } from './stockLedgerService.ts'
import { createCompletedForOrderArrival } from './stockReceiptService.ts'

export interface ProcurementUpdate {
  supplierId: number | null
  purchasePrice: number | null
  status: string | null
  expectedDate: string | null
  note: string | null
}

const OPEN_STATUSES = ['NEED_ORDER', 'ASKED', 'ORDERED']
const ALL_STATUSES = ['NEED_ORDER', 'ASKED', 'ORDERED', 'ARRIVED', 'CANCELLED']

const ITEM_SQL =
  'SELECT i.*, o.order_code, o.status AS order_status, o.customer_name, d.line_type, d.spec, p.sku,' +
  ' s.name AS supplier_name, u.user_name AS updated_by_name, r.receipt_code' +
  ' FROM procurement_item i' +
  ' LEFT JOIN orders o ON o.order_id = i.order_id' +
  ' LEFT JOIN order_detail d ON d.order_detail_id = i.order_detail_id' +
  ' LEFT JOIN products p ON p.product_id = i.product_id' +
  ' LEFT JOIN supplier s ON s.supplier_id = i.supplier_id' +
  ' LEFT JOIN users u ON u.user_id = i.updated_by' +
  ' LEFT JOIN stock_receipt r ON r.receipt_id = i.receipt_id'

function toDTO(item: Row) {
  return {
    id: item.procurement_id,
    orderId: item.order_id ?? 0,
    orderCode: item.order_code,
    orderStatus: item.order_status,
    customerName: item.customer_name,
    orderDetailId: item.order_detail_id,
    lineType: item.line_type,
    productId: item.product_id,
    productSku: item.sku,
    name: item.name,
    spec: item.spec,
    quantity: item.quantity,
    supplierId: item.supplier_id,
    supplierName: item.supplier_name,
    purchasePrice: item.purchase_price,
    status: item.status,
    expectedDate: item.expected_date,
    note: item.note,
    updatedByName: item.updated_by_name,
    updatedAt: item.updated_at,
    createdAt: item.created_at,
    receiptId: item.receipt_id,
    receiptCode: item.receipt_code,
  }
}

async function findItem(id: number): Promise<Row> {
  const item = await findOne(ITEM_SQL + ' WHERE i.procurement_id = ?', [id])
  if (item === null) {
    throw new AppException('PROCUREMENT_NOT_FOUND')
  }
  return item
}

function parseStatus(status: string, errorName: ErrorName): string {
  const value = status.trim().toUpperCase()
  if (!ALL_STATUSES.includes(value)) {
    throw new AppException(errorName)
  }
  return value
}

export async function listProcurements(status: string | null, supplierId: number | null, orderId: number | null, page: number, size: number) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('PROCUREMENT_PAGING_INVALID')
  }
  let statuses = OPEN_STATUSES
  if (status !== null && !isBlank(status)) {
    statuses = [parseStatus(status, 'PROCUREMENT_FILTER_INVALID')]
  }
  let where = ' WHERE i.status IN (?)'
  const params: any[] = [statuses]
  if (supplierId !== null) {
    where += ' AND i.supplier_id = ?'
    params.push(supplierId)
  }
  if (orderId !== null) {
    where += ' AND i.order_id = ?'
    params.push(orderId)
  }
  const count = await findOne('SELECT COUNT(*) AS total FROM procurement_item i' + where, params)
  const items = await findAll(ITEM_SQL + where + ' ORDER BY i.procurement_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
  return toPage(items.map(toDTO), page, size, count?.total ?? 0)
}

export async function updateProcurement(id: number, request: ProcurementUpdate, actor: Row) {
  return await transaction(async () => {
    await lockRow('procurement_item', 'procurement_id', id)
    const item = await findItem(id)
    if (!OPEN_STATUSES.includes(item.status)) {
      throw new AppException('PROCUREMENT_CLOSED')
    }
    if (request.status !== null) {
      const newStatus = parseStatus(request.status, 'PROCUREMENT_STATUS_INVALID')
      if (!OPEN_STATUSES.includes(newStatus)) {
        throw new AppException('PROCUREMENT_STATUS_INVALID')
      }
      item.status = newStatus
    }
    if (request.purchasePrice !== null) {
      if (request.purchasePrice < 0) {
        throw new AppException('PROCUREMENT_PRICE_INVALID')
      }
      requireMoney(request.purchasePrice, 'Giá nhập')
      item.purchase_price = request.purchasePrice
    }
    if (request.supplierId !== null) {
      const supplier = await findOne('SELECT supplier_id FROM supplier WHERE supplier_id = ?', [request.supplierId])
      if (supplier === null) {
        throw new AppException('SUPPLIER_NOT_FOUND')
      }
      item.supplier_id = request.supplierId
    }
    if (request.expectedDate !== null) {
      item.expected_date = request.expectedDate
    }
    if (request.note !== null) {
      item.note = optionalText(request.note, 'Ghi chú', MAX_NOTE)
    }
    await execute(
      'UPDATE procurement_item SET status = ?, purchase_price = ?, supplier_id = ?, expected_date = ?, note = ?, updated_by = ?, updated_at = ? WHERE procurement_id = ?',
      [item.status, item.purchase_price, item.supplier_id, item.expected_date, item.note, actor.user_id, now(), id],
    )
    return toDTO(await findItem(id))
  })
}

async function moveOrderForwardIfComplete(order: Row, actor: Row): Promise<void> {
  if (order.status !== 'WAITING_STOCK') {
    return
  }
  const missing = await findOne("SELECT order_detail_id FROM order_detail WHERE order_id = ? AND fulfillment = 'TO_ORDER' LIMIT 1", [order.order_id])
  if (missing !== null) {
    return
  }
  let newStatus = 'READY'
  if (order.needs_assembly === true) {
    newStatus = 'WAITING_ASSEMBLY'
  }
  await execute('UPDATE orders SET status = ? WHERE order_id = ?', [newStatus, order.order_id])
  await writeHistory(order.order_id, order.status, newStatus, actor.email, 'Hàng về đủ')
  await sendStatusChanged(order.order_id, null)
}

export async function arrive(id: number, actor: Row) {
  return await transaction(async () => {
    await lockRow('procurement_item', 'procurement_id', id)
    const item = await findItem(id)
    if (!OPEN_STATUSES.includes(item.status)) {
      throw new AppException('PROCUREMENT_CLOSED')
    }
    const order = await findOne('SELECT * FROM orders WHERE order_id = ?', [item.order_id])
    if (order === null || order.status === 'CANCELLED') {
      throw new AppException('PROCUREMENT_CLOSED')
    }

    const line = { productId: item.product_id, name: item.name, quantity: item.quantity, purchasePrice: item.purchase_price }
    const receipt = await createCompletedForOrderArrival(order, [line], actor)
    if (item.supplier_id !== null) {
      await execute('UPDATE stock_receipt SET supplier_id = ? WHERE receipt_id = ?', [item.supplier_id, receipt.receipt_id])
    }

    if (item.product_id !== null) {
      const reason = 'Giữ hàng về cho đơn ' + order.order_code
      const taken = await decrease(item.product_id, item.quantity, 'SALE', 'ORDER', order.order_id, actor.email, reason)
      if (!taken) {
        throw new AppException('OUT_OF_STOCK')
      }
    }

    if (item.order_detail_id !== null) {
      await execute("UPDATE order_detail SET fulfillment = 'ARRIVED' WHERE order_detail_id = ?", [item.order_detail_id])
    }
    await execute("UPDATE procurement_item SET status = 'ARRIVED', receipt_id = ?, updated_by = ?, updated_at = ? WHERE procurement_id = ?", [
      receipt.receipt_id,
      actor.user_id,
      now(),
      id,
    ])
    await moveOrderForwardIfComplete(order, actor)
    return toDTO(await findItem(id))
  })
}

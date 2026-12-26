import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import {
  MAX_LINE_TEXT,
  MAX_LINES,
  MAX_RECEIPT_QUANTITY,
  optionalText,
  requireMoney,
  requireQuantity,
  trimOrNull,
} from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'
import { decrease, increase } from './stockLedgerService.ts'

export type StockReceiptStatus = 'DRAFT' | 'COMPLETED' | 'CANCELLED'

export const STOCK_RECEIPT_STATUSES: StockReceiptStatus[] = ['DRAFT', 'COMPLETED', 'CANCELLED']

export interface StockReceiptLineRequest {
  productId: number | null
  newProductName: string | null
  newProductSku: string | null
  newProductCategoryId: number | null
  plannedSalePrice: number | null
  quantity: number
  purchasePrice: number | null
}

export interface StockReceiptRequest {
  supplierId: number | null
  receivedDate: string | null
  note: string | null
  lines: (StockReceiptLineRequest | null)[] | null
}

export interface ArrivalLine {
  productId: number | null
  name: string | null
  quantity: number
  purchasePrice: number | null
}

const REF_TYPE = 'RECEIPT'

const RECEIPT_SQL =
  'SELECT r.*, s.name AS supplier_name, o.order_code, u.user_name AS created_by_name' +
  ' FROM stock_receipt r' +
  ' LEFT JOIN supplier s ON s.supplier_id = r.supplier_id' +
  ' LEFT JOIN orders o ON o.order_id = r.order_id' +
  ' LEFT JOIN users u ON u.user_id = r.created_by'

function toLineDTO(line: Row) {
  return {
    id: line.line_id,
    productId: line.product_id,
    sku: line.sku,
    name: line.item_name,
    newProductName: line.new_product_name,
    newProductSku: line.new_product_sku,
    newProductCategoryId: line.new_product_category_id,
    plannedSalePrice: line.planned_sale_price,
    quantity: line.quantity,
    purchasePrice: line.purchase_price,
    lineTotal: line.purchase_price * line.quantity,
  }
}

function toSummaryDTO(receipt: Row) {
  return {
    id: receipt.receipt_id,
    receiptCode: receipt.receipt_code,
    supplierId: receipt.supplier_id,
    supplierName: receipt.supplier_name,
    receivedDate: receipt.received_date,
    status: receipt.status,
    totalCost: receipt.total_cost,
    orderCode: receipt.order_code,
    createdBy: receipt.created_by_name,
    createdAt: receipt.created_at,
    completedAt: receipt.completed_at,
  }
}

async function findLines(receiptId: number): Promise<Row[]> {
  return await findAll(
    'SELECT l.*, p.sku FROM stock_receipt_line l LEFT JOIN products p ON p.product_id = l.product_id WHERE l.receipt_id = ? ORDER BY l.line_id ASC',
    [receiptId],
  )
}

async function findForUpdate(id: number): Promise<Row> {
  const receipt = await findOne('SELECT * FROM stock_receipt WHERE receipt_id = ? FOR UPDATE', [id])
  if (receipt === null) {
    throw new AppException('RECEIPT_NOT_FOUND')
  }
  return receipt
}

async function checkSupplier(supplierId: number | null): Promise<void> {
  if (supplierId === null) {
    return
  }
  const supplier = await findOne('SELECT supplier_id FROM supplier WHERE supplier_id = ?', [supplierId])
  if (supplier === null) {
    throw new AppException('SUPPLIER_NOT_FOUND')
  }
}

async function existsBySku(sku: string): Promise<boolean> {
  return (await findOne('SELECT product_id FROM products WHERE sku = ? LIMIT 1', [sku])) !== null
}

async function buildNewProductLine(request: StockReceiptLineRequest, newSkus: string[]): Promise<Row> {
  const name = trimOrNull(request.newProductName)
  if (name === null) {
    throw new AppException('RECEIPT_LINE_INVALID')
  }
  if (request.plannedSalePrice !== null && request.plannedSalePrice < 0) {
    throw new AppException('RECEIPT_LINE_INVALID')
  }
  optionalText(name, 'Tên hàng mới', MAX_LINE_TEXT)
  if (request.plannedSalePrice !== null) {
    requireMoney(request.plannedSalePrice, 'Giá bán dự kiến')
  }
  const sku = optionalText(request.newProductSku, 'SKU', 64)
  if (sku !== null) {
    if ((await existsBySku(sku)) || newSkus.includes(sku)) {
      throw new AppException('RECEIPT_SKU_EXISTED')
    }
    newSkus.push(sku)
  }
  if (request.newProductCategoryId !== null) {
    const category = await findOne('SELECT category_id FROM category WHERE category_id = ?', [request.newProductCategoryId])
    if (category === null) {
      throw new AppException('CATEGORY_NOT_FOUND')
    }
  }
  return {
    quantity: request.quantity,
    purchase_price: request.purchasePrice,
    item_name: name,
    new_product_name: name,
    new_product_sku: sku,
    new_product_category_id: request.newProductCategoryId,
    planned_sale_price: request.plannedSalePrice,
  }
}

async function buildLines(requests: (StockReceiptLineRequest | null)[] | null): Promise<Row[]> {
  if (requests === null || requests.length === 0) {
    throw new AppException('RECEIPT_LINES_REQUIRED')
  }
  if (requests.length > MAX_LINES) {
    throw new AppException('INPUT_INVALID', 'Một phiếu nhập tối đa ' + MAX_LINES + ' dòng')
  }
  const lines: Row[] = []
  const newSkus: string[] = []
  for (const request of requests) {
    if (request === null || request.quantity < 1) {
      throw new AppException('RECEIPT_LINE_INVALID')
    }
    if (request.purchasePrice === null || request.purchasePrice < 0) {
      throw new AppException('RECEIPT_LINE_INVALID')
    }
    requireQuantity(request.quantity, MAX_RECEIPT_QUANTITY, 'Số lượng nhập')
    requireMoney(request.purchasePrice, 'Giá nhập')
    if (request.productId === null) {
      lines.push(await buildNewProductLine(request, newSkus))
      continue
    }
    const product = await findOne('SELECT product_id, product_name FROM products WHERE product_id = ?', [request.productId])
    if (product === null) {
      throw new AppException('PRODUCT_NOT_FOUND')
    }
    lines.push({
      quantity: request.quantity,
      purchase_price: request.purchasePrice,
      product_id: product.product_id,
      item_name: product.product_name,
    })
  }
  return lines
}

function sumCost(lines: Row[]): number {
  let total = 0
  for (const line of lines) {
    total += line.purchase_price * line.quantity
  }
  return total
}

async function saveLines(receiptId: number, lines: Row[]): Promise<void> {
  for (const line of lines) {
    await insert('stock_receipt_line', { ...line, receipt_id: receiptId })
  }
}

async function generateReceiptCode(time: string): Promise<string> {
  const prefix = 'PN' + time.substring(0, 10).replaceAll('-', '') + '-'
  const row = await findOne('SELECT COUNT(*) AS total FROM stock_receipt WHERE receipt_code LIKE ?', [prefix + '%'])
  return prefix + String((row?.total ?? 0) + 1).padStart(4, '0')
}

export async function getReceipts(
  status: StockReceiptStatus | null,
  supplierId: number | null,
  fromDate: string | null,
  toDate: string | null,
  page: number,
  size: number,
) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('RECEIPT_PAGING_INVALID')
  }
  let where = ' WHERE 1 = 1'
  const params: any[] = []
  if (status !== null) {
    where += ' AND r.status = ?'
    params.push(status)
  }
  if (supplierId !== null && supplierId !== 0) {
    where += ' AND r.supplier_id = ?'
    params.push(supplierId)
  }
  if (fromDate !== null) {
    where += ' AND r.received_date >= ?'
    params.push(fromDate)
  }
  if (toDate !== null) {
    where += ' AND r.received_date <= ?'
    params.push(toDate)
  }
  const count = await findOne('SELECT COUNT(*) AS total FROM stock_receipt r' + where, params)
  const receipts = await findAll(RECEIPT_SQL + where + ' ORDER BY r.receipt_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
  return toPage(receipts.map(toSummaryDTO), page, size, count?.total ?? 0)
}

export async function getReceipt(id: number) {
  const receipt = await findOne(RECEIPT_SQL + ' WHERE r.receipt_id = ?', [id])
  if (receipt === null) {
    throw new AppException('RECEIPT_NOT_FOUND')
  }
  const lines = await findLines(id)
  return {
    id: receipt.receipt_id,
    receiptCode: receipt.receipt_code,
    supplierId: receipt.supplier_id,
    supplierName: receipt.supplier_name,
    receivedDate: receipt.received_date,
    note: receipt.note,
    status: receipt.status,
    totalCost: receipt.total_cost,
    orderId: receipt.order_id,
    orderCode: receipt.order_code,
    createdBy: receipt.created_by_name,
    createdAt: receipt.created_at,
    completedAt: receipt.completed_at,
    cancelledAt: receipt.cancelled_at,
    lines: lines.map(toLineDTO),
  }
}

export async function createReceipt(request: StockReceiptRequest, actor: Row) {
  return await transaction(async () => {
    const lines = await buildLines(request.lines)
    const time = now()
    const code = await generateReceiptCode(time)
    await checkSupplier(request.supplierId)
    const id = await insert('stock_receipt', {
      receipt_code: code,
      supplier_id: request.supplierId,
      received_date: request.receivedDate ?? time.substring(0, 10),
      note: trimOrNull(request.note),
      status: 'DRAFT',
      total_cost: sumCost(lines),
      created_by: actor.user_id,
      created_at: time,
    })
    await saveLines(id, lines)
    return await getReceipt(id)
  })
}

export async function updateReceipt(id: number, request: StockReceiptRequest) {
  return await transaction(async () => {
    const receipt = await findForUpdate(id)
    if (receipt.status !== 'DRAFT') {
      throw new AppException('RECEIPT_NOT_DRAFT')
    }
    const lines = await buildLines(request.lines)
    await checkSupplier(request.supplierId)
    await execute('UPDATE stock_receipt SET supplier_id = ?, received_date = ?, note = ?, total_cost = ? WHERE receipt_id = ?', [
      request.supplierId,
      request.receivedDate ?? receipt.received_date,
      trimOrNull(request.note),
      sumCost(lines),
      id,
    ])
    await execute('DELETE FROM stock_receipt_line WHERE receipt_id = ?', [id])
    await saveLines(id, lines)
    return await getReceipt(id)
  })
}

async function createHiddenProduct(line: Row): Promise<number> {
  if (line.new_product_sku !== null && (await existsBySku(line.new_product_sku))) {
    throw new AppException('RECEIPT_SKU_EXISTED')
  }
  return await insert('products', {
    product_name: line.new_product_name,
    sku: line.new_product_sku,
    category_id: line.new_product_category_id,
    product_price: line.planned_sale_price ?? 0,
    quantity: 0,
    is_active: false,
    min_order_qty: 1,
    sold_count: 0,
    created_at: now(),
  })
}

export async function completeReceipt(id: number, actor: Row) {
  return await transaction(async () => {
    const receipt = await findForUpdate(id)
    if (receipt.status !== 'DRAFT') {
      throw new AppException('RECEIPT_NOT_DRAFT')
    }
    const lines = await findLines(id)
    if (lines.length === 0) {
      throw new AppException('RECEIPT_LINES_REQUIRED')
    }
    const reason = 'Nhập kho theo phiếu ' + receipt.receipt_code
    for (const line of lines) {
      let productId = line.product_id
      if (productId === null) {
        productId = await createHiddenProduct(line)
        await execute('UPDATE stock_receipt_line SET product_id = ? WHERE line_id = ?', [productId, line.line_id])
      }
      await increase(productId, line.quantity, 'RECEIPT', REF_TYPE, id, actor.email, reason)
    }
    await execute("UPDATE stock_receipt SET status = 'COMPLETED', completed_at = ? WHERE receipt_id = ?", [now(), id])
    return await getReceipt(id)
  })
}

async function returnStock(receipt: Row, lines: Row[], actor: Row): Promise<void> {
  const needed = new Map<number, number>()
  for (const line of lines) {
    if (line.product_id !== null) {
      needed.set(line.product_id, (needed.get(line.product_id) ?? 0) + line.quantity)
    }
  }
  for (const [productId, quantity] of needed) {
    const product = await findOne('SELECT quantity FROM products WHERE product_id = ?', [productId])
    if (product === null || product.quantity < quantity) {
      throw new AppException('RECEIPT_CANCEL_STOCK_INSUFFICIENT')
    }
  }
  const reason = 'Hủy phiếu nhập ' + receipt.receipt_code
  for (const line of lines) {
    if (line.product_id === null) {
      continue
    }
    const decreased = await decrease(line.product_id, line.quantity, 'RECEIPT_CANCEL', REF_TYPE, receipt.receipt_id, actor.email, reason)
    if (!decreased) {
      throw new AppException('RECEIPT_CANCEL_STOCK_INSUFFICIENT')
    }
  }
}

export async function cancelReceipt(id: number, actor: Row) {
  return await transaction(async () => {
    const receipt = await findForUpdate(id)
    if (receipt.status === 'CANCELLED') {
      throw new AppException('RECEIPT_ALREADY_CANCELLED')
    }
    const lines = await findLines(id)
    if (receipt.status === 'COMPLETED') {
      if (actor.role !== 'ADMIN') {
        throw new AppException('RECEIPT_CANCEL_FORBIDDEN')
      }
      if (receipt.order_id !== null) {
        throw new AppException('RECEIPT_LINKED_TO_ORDER')
      }
      await returnStock(receipt, lines, actor)
    }
    await execute("UPDATE stock_receipt SET status = 'CANCELLED', cancelled_at = ? WHERE receipt_id = ?", [now(), id])
    return await getReceipt(id)
  })
}

async function buildArrivalLines(inputs: ArrivalLine[]): Promise<Row[]> {
  const lines: Row[] = []
  for (const input of inputs) {
    const purchasePrice = input.purchasePrice ?? 0
    if (input.quantity < 1 || purchasePrice < 0) {
      throw new AppException('RECEIPT_LINE_INVALID')
    }
    let name = trimOrNull(input.name)
    if (name === null && input.productId !== null) {
      const product = await findOne('SELECT product_name FROM products WHERE product_id = ?', [input.productId])
      name = product?.product_name ?? null
    }
    if (name === null) {
      throw new AppException('RECEIPT_LINE_INVALID')
    }
    lines.push({ product_id: input.productId, item_name: name, quantity: input.quantity, purchase_price: purchasePrice })
  }
  return lines
}

export async function createCompletedForOrderArrival(order: Row, inputs: ArrivalLine[], actor: Row): Promise<Row> {
  return await transaction(async () => {
    if (inputs.length === 0) {
      throw new AppException('RECEIPT_LINES_REQUIRED')
    }
    const lines = await buildArrivalLines(inputs)
    const time = now()
    const code = await generateReceiptCode(time)
    const id = await insert('stock_receipt', {
      receipt_code: code,
      received_date: time.substring(0, 10),
      order_id: order.order_id,
      note: 'Hàng về cho đơn ' + order.order_code,
      status: 'COMPLETED',
      total_cost: sumCost(lines),
      created_by: actor.user_id,
      created_at: time,
      completed_at: time,
    })
    await saveLines(id, lines)
    const reason = 'Nhập kho theo phiếu ' + code + ' (hàng về cho đơn ' + order.order_code + ')'
    for (const line of lines) {
      if (line.product_id !== null) {
        await increase(line.product_id, line.quantity, 'RECEIPT', REF_TYPE, id, actor.email, reason)
      }
    }
    return (await findOne('SELECT * FROM stock_receipt WHERE receipt_id = ?', [id])) as Row
  })
}

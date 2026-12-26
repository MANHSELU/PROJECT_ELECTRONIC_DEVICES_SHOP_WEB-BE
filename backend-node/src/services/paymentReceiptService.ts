import { execute, findAll, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addDays, now, toDateText } from '../utils/dates.ts'
import { isBlank, MAX_NOTE, optionalText, requireBigMoney, trimOrNull } from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'
import { fixPage, fixSize } from '../utils/paging.ts'

export type ReceiptMethod = 'CASH' | 'BANK_TRANSFER'
export type ReceiptType = 'DEPOSIT' | 'COLLECT' | 'REFUND'

export const RECEIPT_METHODS: ReceiptMethod[] = ['CASH', 'BANK_TRANSFER']
export const RECEIPT_TYPES: ReceiptType[] = ['DEPOSIT', 'COLLECT', 'REFUND']

export interface ReceiptRequest {
  type?: ReceiptType | null
  method?: ReceiptMethod | null
  amount?: number | null
  note?: string | null
}

export interface ReceiptFilter {
  from: string | null
  to: string | null
  method: ReceiptMethod | null
  type: ReceiptType | null
  staffId: number | null
  keyword: string | null
}

const LEGACY_DEPOSIT_NOTE = 'Tiền cọc ghi nhận trước khi có phiếu thu'
const PAID_BEFORE_NOTE = 'Đã thanh toán trước đó'
const COLLECT_NOTE = 'Thu đủ tiền đơn hàng'

const RECEIPT_SQL =
  'SELECT r.*, o.order_code, o.customer_name, o.customer_phone, o.receiver_name, o.receiver_phone,' +
  ' creator.user_name AS created_by_name, canceller.user_name AS cancelled_by_name' +
  ' FROM payment_receipt r' +
  ' JOIN orders o ON o.order_id = r.order_id' +
  ' LEFT JOIN users creator ON creator.user_id = r.created_by' +
  ' LEFT JOIN users canceller ON canceller.user_id = r.cancelled_by'

function toReceiptDTO(receipt: Row) {
  return {
    id: receipt.receipt_id,
    code: receipt.receipt_code,
    orderId: receipt.order_id,
    orderCode: receipt.order_code,
    customerName: receipt.customer_name ?? receipt.receiver_name,
    customerPhone: receipt.customer_phone ?? receipt.receiver_phone,
    type: receipt.receipt_type,
    method: receipt.method,
    amount: receipt.amount,
    note: receipt.note,
    shiftId: receipt.shift_id,
    createdById: receipt.created_by,
    createdByName: receipt.created_by_name,
    createdAt: receipt.created_at,
    cancelled: receipt.cancelled === true,
    cancelReason: receipt.cancel_reason,
    cancelledAt: receipt.cancelled_at,
    cancelledByName: receipt.cancelled_by_name,
  }
}

async function findOrder(orderId: number): Promise<Row> {
  const order = await findOne('SELECT * FROM orders WHERE order_id = ?', [orderId])
  if (order === null) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  return order
}

async function findReceipt(id: number): Promise<Row> {
  const receipt = await findOne(RECEIPT_SQL + ' WHERE r.receipt_id = ?', [id])
  if (receipt === null) {
    throw new AppException('PAYMENT_RECEIPT_NOT_FOUND')
  }
  return receipt
}

async function findActor(email: string): Promise<Row> {
  const actor = await findOne('SELECT * FROM users WHERE email = ?', [email])
  if (actor === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  return actor
}

async function findReceiptRows(orderId: number): Promise<Row[]> {
  return await findAll('SELECT * FROM payment_receipt WHERE order_id = ? ORDER BY receipt_id ASC', [orderId])
}

export async function findOpenShift(userId: number): Promise<Row | null> {
  return await findOne("SELECT * FROM cash_shift WHERE staff_id = ? AND status = 'OPEN' ORDER BY shift_id DESC LIMIT 1", [userId])
}

export async function getShiftReceipts(shiftId: number) {
  const receipts = await findAll(RECEIPT_SQL + ' WHERE r.shift_id = ? ORDER BY r.receipt_id ASC', [shiftId])
  return receipts.map(toReceiptDTO)
}

export async function getOrderReceipts(orderId: number) {
  await findOrder(orderId)
  const receipts = await findAll(RECEIPT_SQL + ' WHERE r.order_id = ? ORDER BY r.receipt_id ASC', [orderId])
  return receipts.map(toReceiptDTO)
}

export async function getReceipt(id: number) {
  return toReceiptDTO(await findReceipt(id))
}

export async function hasReceipts(orderId: number): Promise<boolean> {
  const row = await findOne('SELECT COUNT(*) AS total FROM payment_receipt WHERE order_id = ?', [orderId])
  return row !== null && row.total > 0
}

export async function requireShiftForMethod(actor: Row, method: ReceiptMethod): Promise<Row | null> {
  const shift = await findOpenShift(actor.user_id)
  if (method === 'CASH' && shift === null) {
    throw new AppException('CASH_SHIFT_REQUIRED')
  }
  return shift
}

async function calculateReceiptPaid(order: Row): Promise<number> {
  const receipts = await findReceiptRows(order.order_id)
  if (receipts.length === 0) {
    if (order.payment_status === 'PAID') {
      return order.total_price ?? 0
    }
    return order.deposit_amount ?? 0
  }
  let paid = 0
  for (const receipt of receipts) {
    if (receipt.cancelled === true) {
      continue
    }
    if (receipt.receipt_type === 'REFUND') {
      paid -= receipt.amount
    } else {
      paid += receipt.amount
    }
  }
  return paid
}

async function calculateRemaining(order: Row): Promise<number> {
  if (order.payment_status === 'PAID') {
    return 0
  }
  const remaining = (order.total_price ?? 0) - (await calculateReceiptPaid(order))
  return Math.max(remaining, 0)
}

async function checkRefund(order: Row, amount: number, note: string | null): Promise<void> {
  if (note === null) {
    throw new AppException('PAYMENT_RECEIPT_REFUND_REASON_REQUIRED')
  }
  if (amount > (await calculateReceiptPaid(order))) {
    throw new AppException('PAYMENT_RECEIPT_REFUND_TOO_MUCH')
  }
}

async function checkIncome(order: Row, amount: number): Promise<void> {
  if (order.status === 'CANCELLED') {
    throw new AppException('PAYMENT_RECEIPT_ORDER_CANCELLED')
  }
  if (amount > (await calculateRemaining(order))) {
    throw new AppException('PAYMENT_RECEIPT_OVERPAY')
  }
}

function defaultMethodOf(order: Row): ReceiptMethod {
  if (order.payment_method === 'CASH') {
    return 'CASH'
  }
  return 'BANK_TRANSFER'
}

async function generateCode(type: ReceiptType, time: string): Promise<string> {
  let prefix = 'PT'
  if (type === 'REFUND') {
    prefix = 'PC'
  }
  prefix += time.substring(2, 10).replaceAll('-', '')
  const row = await findOne('SELECT COUNT(*) AS total FROM payment_receipt WHERE receipt_code LIKE ?', [prefix + '%'])
  return prefix + String((row?.total ?? 0) + 1).padStart(3, '0')
}

async function saveReceipt(
  orderId: number,
  type: ReceiptType,
  method: ReceiptMethod,
  amount: number,
  note: string | null,
  shift: Row | null,
  actor: Row,
): Promise<number> {
  const time = now()
  return await insert('payment_receipt', {
    receipt_code: await generateCode(type, time),
    order_id: orderId,
    receipt_type: type,
    method: method,
    amount: amount,
    note: note,
    shift_id: shift?.shift_id ?? null,
    created_by: actor.user_id,
    created_at: time,
    cancelled: false,
  })
}

async function convertLegacyDeposit(order: Row, actor: Row): Promise<void> {
  if (await hasReceipts(order.order_id)) {
    return
  }
  if (order.payment_status === 'PAID') {
    await saveReceipt(order.order_id, 'COLLECT', defaultMethodOf(order), order.total_price ?? 0, PAID_BEFORE_NOTE, null, actor)
    return
  }
  const deposit = order.deposit_amount ?? 0
  if (deposit > 0) {
    await saveReceipt(order.order_id, 'DEPOSIT', defaultMethodOf(order), deposit, LEGACY_DEPOSIT_NOTE, null, actor)
  }
}

function decidePaymentStatus(order: Row, paid: number, collected: number, hasRefund: boolean): string | null {
  const total = order.total_price ?? 0
  if (total > 0 && paid >= total) {
    return 'PAID'
  }
  if (paid <= 0 && hasRefund) {
    return 'REFUNDED'
  }
  if (order.status === 'DELIVERED' && hasRefund && collected >= total) {
    return 'PAID'
  }
  if (order.payment_status === 'PAID' || order.payment_status === 'REFUNDED') {
    return 'UNPAID'
  }
  return order.payment_status
}

async function syncOrderMoney(orderId: number): Promise<void> {
  const order = await findOrder(orderId)
  const receipts = await findReceiptRows(orderId)
  let deposit = 0
  let paid = 0
  let collected = 0
  let hasRefund = false
  for (const receipt of receipts) {
    if (receipt.cancelled === true) {
      continue
    }
    if (receipt.receipt_type === 'REFUND') {
      paid -= receipt.amount
      hasRefund = true
      continue
    }
    if (receipt.receipt_type === 'DEPOSIT') {
      deposit += receipt.amount
    }
    paid += receipt.amount
    collected += receipt.amount
  }
  const paymentStatus = decidePaymentStatus(order, paid, collected, hasRefund)
  await execute('UPDATE orders SET deposit_amount = ?, paid_amount = ?, payment_status = ? WHERE order_id = ?', [deposit, paid, paymentStatus, orderId])
}

export async function createReceipt(orderId: number, request: ReceiptRequest, actorEmail: string): Promise<any> {
  return await transaction(async () => {
    const type = request.type ?? null
    const method = request.method ?? null
    const amount = request.amount ?? null
    if (type === null || method === null) {
      throw new AppException('PAYMENT_RECEIPT_REQUEST_INVALID')
    }
    if (amount === null || amount <= 0) {
      throw new AppException('PAYMENT_RECEIPT_AMOUNT_INVALID')
    }
    requireBigMoney(amount, 'Số tiền')
    await lockRow('orders', 'order_id', orderId)
    const order = await findOrder(orderId)
    const note = optionalText(request.note, 'Ghi chú', MAX_NOTE)
    if (type === 'REFUND') {
      await checkRefund(order, amount, note)
    } else {
      await checkIncome(order, amount)
    }
    const actor = await findActor(actorEmail)
    const shift = await requireShiftForMethod(actor, method)

    await convertLegacyDeposit(order, actor)
    const receiptId = await saveReceipt(orderId, type, method, amount, note, shift, actor)
    await syncOrderMoney(orderId)
    return await getReceipt(receiptId)
  })
}

export async function addDeposit(orderId: number, amount: number, method: ReceiptMethod, shift: Row | null, actor: Row): Promise<void> {
  await transaction(async () => {
    await saveReceipt(orderId, 'DEPOSIT', method, amount, 'Tiền cọc khi lên đơn', shift, actor)
    await syncOrderMoney(orderId)
  })
}

export async function collectRemaining(orderId: number, method: ReceiptMethod | null, note: string | null, actorEmail: string): Promise<void> {
  await transaction(async () => {
    await lockRow('orders', 'order_id', orderId)
    const order = await findOrder(orderId)
    const remaining = await calculateRemaining(order)
    if (remaining <= 0) {
      return
    }
    const collectMethod = method ?? defaultMethodOf(order)
    const actor = await findActor(actorEmail)
    const shift = await requireShiftForMethod(actor, collectMethod)
    await convertLegacyDeposit(order, actor)
    await saveReceipt(orderId, 'COLLECT', collectMethod, remaining, trimOrNull(note) ?? COLLECT_NOTE, shift, actor)
    await syncOrderMoney(orderId)
  })
}

export async function cancelReceipt(id: number, reasonText: string | null, actor: Row) {
  return await transaction(async () => {
    const reason = optionalText(reasonText, 'Lý do', MAX_NOTE)
    if (reason === null) {
      throw new AppException('PAYMENT_RECEIPT_CANCEL_REASON_REQUIRED')
    }
    await lockRow('payment_receipt', 'receipt_id', id)
    const receipt = await findReceipt(id)
    if (receipt.cancelled === true) {
      throw new AppException('PAYMENT_RECEIPT_ALREADY_CANCELLED')
    }
    const shift = await findOne('SELECT * FROM cash_shift WHERE shift_id = ?', [receipt.shift_id])
    if (shift !== null && shift.status === 'CLOSED') {
      throw new AppException('PAYMENT_RECEIPT_SHIFT_CLOSED')
    }
    await execute('UPDATE payment_receipt SET cancelled = true, cancel_reason = ?, cancelled_at = ?, cancelled_by = ? WHERE receipt_id = ?', [
      reason,
      now(),
      actor.user_id,
      id,
    ])
    await syncOrderMoney(receipt.order_id)
    return await getReceipt(id)
  })
}

function sumReceipts(receipts: Row[]) {
  let cashIn = 0
  let cashOut = 0
  let bankIn = 0
  let bankOut = 0
  let receiptCount = 0
  for (const receipt of receipts) {
    if (receipt.cancelled === true) {
      continue
    }
    receiptCount++
    const isRefund = receipt.receipt_type === 'REFUND'
    const isCash = receipt.method === 'CASH'
    if (isCash && isRefund) {
      cashOut += receipt.amount
    } else if (isCash) {
      cashIn += receipt.amount
    } else if (isRefund) {
      bankOut += receipt.amount
    } else {
      bankIn += receipt.amount
    }
  }
  return { cashIn: cashIn, cashOut: cashOut, bankIn: bankIn, bankOut: bankOut, receiptCount: receiptCount }
}

export async function searchReceipts(filter: ReceiptFilter, pageInput: number, sizeInput: number) {
  const page = fixPage(pageInput)
  const size = fixSize(sizeInput)
  let where = ' WHERE 1 = 1'
  const params: any[] = []
  if (filter.method !== null) {
    where += ' AND r.method = ?'
    params.push(filter.method)
  }
  if (filter.type !== null) {
    where += ' AND r.receipt_type = ?'
    params.push(filter.type)
  }
  if (filter.staffId !== null && filter.staffId !== 0) {
    where += ' AND r.created_by = ?'
    params.push(filter.staffId)
  }
  if (filter.from !== null) {
    where += ' AND r.created_at >= ?'
    params.push(filter.from)
  }
  if (filter.to !== null) {
    where += ' AND r.created_at < ?'
    params.push(toDateText(addDays(new Date(filter.to + 'T00:00:00'), 1)))
  }
  if (!isBlank(filter.keyword)) {
    const like = '%' + (filter.keyword ?? '').trim() + '%'
    where += ' AND (r.receipt_code LIKE ? OR o.order_code LIKE ? OR o.customer_name LIKE ? OR o.customer_phone LIKE ?)'
    params.push(like, like, like, like)
  }
  const allReceipts = await findAll(
    'SELECT r.cancelled, r.receipt_type, r.method, r.amount FROM payment_receipt r JOIN orders o ON o.order_id = r.order_id' + where,
    params,
  )
  const receipts = await findAll(RECEIPT_SQL + where + ' ORDER BY r.receipt_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
  return { ...toPage(receipts.map(toReceiptDTO), page, size, allReceipts.length), ...sumReceipts(allReceipts) }
}

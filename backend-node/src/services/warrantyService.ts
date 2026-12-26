import { execute, findAll, findOne, insert, lockRow, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { booleanBody, dateBody, intBody, textBody } from '../utils/bodyValues.ts'
import { now, today } from '../utils/dates.ts'
import { isBlank, MAX_LINE_TEXT, MAX_NAME, MAX_NOTE, MIN_NAME, optionalText, requireText, trimOrNull } from '../utils/inputRules.ts'
import { checkEnum, numberBody } from '../utils/params.ts'
import { normalizePhone } from '../utils/phone.ts'
import { timeText } from '../utils/timeText.ts'
import {
  canMoveWarranty,
  parseWarrantyResolution,
  parseWarrantyStatus,
  technicianCanMoveWarranty,
  WARRANTY_STATUSES,
} from '../utils/warrantyStatusRules.ts'
import type { WarrantyStatus } from '../utils/warrantyStatusRules.ts'
import { createReceipt } from './paymentReceiptService.ts'
import type { ReceiptMethod } from './paymentReceiptService.ts'
import { decrease } from './stockLedgerService.ts'
import { findDeliveredLine } from './warrantyLookupService.ts'

const RECEIVED_NOTE = 'Tiếp nhận sản phẩm bảo hành'
const RECEIPT_METHODS: ReceiptMethod[] = ['CASH', 'BANK_TRANSFER']

const TICKET_SQL = `SELECT t.*, o.order_code, s.name AS supplier_name, u.user_name AS creator_name
  FROM warranty_ticket t
  LEFT JOIN orders o ON o.order_id = t.order_id
  LEFT JOIN supplier s ON s.supplier_id = t.supplier_id
  LEFT JOIN users u ON u.user_id = t.created_by`

function readTicketRequest(body: any) {
  return {
    orderDetailId: intBody(body.orderDetailId, 'orderDetailId'),
    productId: intBody(body.productId, 'productId'),
    productName: textBody(body.productName, 'productName'),
    serialNumber: textBody(body.serialNumber, 'serialNumber'),
    customerName: textBody(body.customerName, 'customerName'),
    customerPhone: textBody(body.customerPhone, 'customerPhone'),
    issueDescription: textBody(body.issueDescription, 'issueDescription'),
    accessories: textBody(body.accessories, 'accessories'),
    physicalCondition: textBody(body.physicalCondition, 'physicalCondition'),
    inWarranty: booleanBody(body.inWarranty, 'inWarranty'),
    overrideReason: textBody(body.overrideReason, 'overrideReason'),
  }
}

type TicketRequest = ReturnType<typeof readTicketRequest>

function readStatusRequest(body: any) {
  let refundMethod: ReceiptMethod | null = null
  if (body.refundMethod !== undefined && body.refundMethod !== null) {
    refundMethod = checkEnum(body.refundMethod, 'refundMethod', RECEIPT_METHODS)
  }
  return {
    status: textBody(body.status, 'status'),
    note: textBody(body.note, 'note'),
    supplierId: intBody(body.supplierId, 'supplierId'),
    expectedReturnDate: dateBody(body.expectedReturnDate, 'expectedReturnDate'),
    resolution: textBody(body.resolution, 'resolution'),
    refundAmount: numberBody(body.refundAmount, 'refundAmount'),
    refundMethod: refundMethod,
  }
}

type StatusRequest = ReturnType<typeof readStatusRequest>

function isOverdue(ticket: Row): boolean {
  if (ticket.status !== 'SENT_TO_VENDOR' || ticket.expected_return_date === null) {
    return false
  }
  return ticket.expected_return_date < today()
}

async function findHistories(ticketId: number): Promise<Row[]> {
  return await findAll('SELECT * FROM warranty_status_history WHERE ticket_id = ? ORDER BY changed_at ASC, history_id ASC', [ticketId])
}

function toHistoryDTO(history: Row) {
  return {
    fromStatus: history.from_status,
    toStatus: history.to_status,
    note: history.note,
    changedBy: history.changed_by,
    changedAt: timeText(history.changed_at),
  }
}

function toTicketDTO(ticket: Row, histories: Row[]) {
  return {
    id: ticket.ticket_id,
    code: ticket.ticket_code,
    orderId: ticket.order_id,
    orderCode: ticket.order_code,
    orderDetailId: ticket.order_detail_id,
    productId: ticket.product_id,
    productName: ticket.product_name,
    serialNumber: ticket.serial_number,
    customerName: ticket.customer_name,
    customerPhone: ticket.customer_phone,
    issueDescription: ticket.issue_description,
    accessories: ticket.accessories,
    physicalCondition: ticket.physical_condition,
    inWarranty: ticket.in_warranty,
    warrantyUntil: timeText(ticket.warranty_until),
    warrantyOverridden: ticket.warranty_overridden,
    overrideReason: ticket.override_reason,
    status: ticket.status,
    resolution: ticket.resolution,
    resolutionNote: ticket.resolution_note,
    refundAmount: ticket.refund_amount,
    rejectReason: ticket.reject_reason,
    supplierId: ticket.supplier_id,
    supplierName: ticket.supplier_name,
    expectedReturnDate: ticket.expected_return_date,
    overdue: isOverdue(ticket),
    createdBy: ticket.creator_name,
    receivedAt: timeText(ticket.received_at),
    returnedAt: timeText(ticket.returned_at),
    updatedAt: timeText(ticket.updated_at),
    history: histories.map(toHistoryDTO),
  }
}

function toSummaryDTO(ticket: Row) {
  return {
    id: ticket.ticket_id,
    code: ticket.ticket_code,
    productName: ticket.product_name,
    serialNumber: ticket.serial_number,
    customerName: ticket.customer_name,
    customerPhone: ticket.customer_phone,
    status: ticket.status,
    inWarranty: ticket.in_warranty,
    supplierName: ticket.supplier_name,
    expectedReturnDate: ticket.expected_return_date,
    overdue: isOverdue(ticket),
    receivedAt: timeText(ticket.received_at),
  }
}

function toCustomerDTO(ticket: Row, histories: Row[]) {
  const timeline = histories.map((history) => ({ status: history.to_status, changedAt: timeText(history.changed_at) }))
  return {
    id: ticket.ticket_id,
    code: ticket.ticket_code,
    productName: ticket.product_name,
    serialNumber: ticket.serial_number,
    status: ticket.status,
    resolution: ticket.resolution,
    receivedAt: timeText(ticket.received_at),
    returnedAt: timeText(ticket.returned_at),
    timeline: timeline,
  }
}

async function findTicket(id: number): Promise<Row> {
  const ticket = await findOne(TICKET_SQL + ' WHERE t.ticket_id = ?', [id])
  if (ticket === null) {
    throw new AppException('WARRANTY_NOT_FOUND')
  }
  return ticket
}

async function countByStatus() {
  const counts: Record<string, number> = {}
  for (const status of WARRANTY_STATUSES) {
    counts[status] = 0
  }
  const rows = await findAll('SELECT status, COUNT(*) AS total FROM warranty_ticket GROUP BY status')
  for (const row of rows) {
    if (row.status !== null) {
      counts[row.status] = row.total
    }
  }
  return counts
}

export async function listTickets(status: string | null, keyword: string | null, page: number, size: number) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('WARRANTY_PAGING_INVALID')
  }
  let where = ' WHERE 1 = 1'
  const params: any[] = []
  if (status !== null && !isBlank(status)) {
    const statusFilter = parseWarrantyStatus(status)
    if (statusFilter === null) {
      throw new AppException('WARRANTY_FILTER_INVALID')
    }
    where += ' AND t.status = ?'
    params.push(statusFilter)
  }
  if (keyword !== null && !isBlank(keyword)) {
    const like = '%' + keyword.trim() + '%'
    where +=
      ' AND (t.ticket_code LIKE ? OR t.customer_name LIKE ? OR t.customer_phone LIKE ? OR t.product_name LIKE ? OR t.serial_number LIKE ?)'
    params.push(like, like, like, like, like)
  }
  const count = await findOne('SELECT COUNT(*) AS total FROM warranty_ticket t' + where, params)
  const total: number = count?.total ?? 0
  const tickets = await findAll(TICKET_SQL + where + ' ORDER BY t.ticket_id DESC LIMIT ? OFFSET ?', [...params, size, page * size])
  return {
    items: tickets.map(toSummaryDTO),
    page: page,
    size: size,
    totalElements: total,
    totalPages: Math.ceil(total / size),
    statusCounts: await countByStatus(),
  }
}

export async function getTicket(id: number) {
  const ticket = await findTicket(id)
  return toTicketDTO(ticket, await findHistories(id))
}

async function createEmptyTicket(request: TicketRequest): Promise<Row> {
  const ticket: Row = {
    order_id: null,
    order_detail_id: null,
    product_id: null,
    product_name: null,
    customer_name: null,
    customer_phone: null,
    warranty_until: null,
    in_warranty: null,
  }
  if (request.orderDetailId !== null) {
    const line = await findDeliveredLine(request.orderDetailId)
    ticket.order_id = line.orderId
    ticket.order_detail_id = line.orderDetailId
    ticket.product_id = line.productId
    ticket.product_name = line.productName
    ticket.customer_name = line.customerName
    ticket.customer_phone = line.customerPhone
    ticket.warranty_until = line.warrantyUntil
    ticket.in_warranty = line.inWarranty
    return ticket
  }
  if (request.productId !== null) {
    const product = await findOne('SELECT product_id FROM products WHERE product_id = ?', [request.productId])
    if (product === null) {
      throw new AppException('PRODUCT_NOT_FOUND')
    }
    ticket.product_id = product.product_id
  }
  return ticket
}

async function fillTypedInfo(ticket: Row, request: TicketRequest): Promise<void> {
  optionalText(request.productName, 'Tên sản phẩm', MAX_LINE_TEXT)
  ticket.serial_number = optionalText(request.serialNumber, 'Số serial', 100)
  ticket.issue_description = optionalText(request.issueDescription, 'Mô tả lỗi', MAX_NOTE)
  ticket.accessories = optionalText(request.accessories, 'Phụ kiện kèm theo', MAX_NOTE)
  ticket.physical_condition = optionalText(request.physicalCondition, 'Tình trạng ngoại quan', MAX_NOTE)
  if (!isBlank(request.customerName)) {
    ticket.customer_name = requireText(request.customerName, 'Tên khách', MIN_NAME, MAX_NAME)
  }
  if (!isBlank(request.productName)) {
    ticket.product_name = trimOrNull(request.productName)
  }
  if (isBlank(ticket.product_name) && ticket.product_id !== null) {
    const product = await findOne('SELECT product_name FROM products WHERE product_id = ?', [ticket.product_id])
    ticket.product_name = product?.product_name ?? null
  }
  if (!isBlank(request.customerPhone)) {
    ticket.customer_phone = normalizePhone(request.customerPhone)
  }
}

function checkRequiredInfo(ticket: Row): void {
  if (isBlank(ticket.product_name) || isBlank(ticket.customer_name)) {
    throw new AppException('WARRANTY_INFO_INVALID')
  }
  if (isBlank(ticket.customer_phone) || isBlank(ticket.issue_description)) {
    throw new AppException('WARRANTY_INFO_INVALID')
  }
  if (ticket.customer_phone.length !== 10 || !ticket.customer_phone.startsWith('0')) {
    throw new AppException('INVALID_PHONE')
  }
}

function applyWarrantyDecision(ticket: Row, request: TicketRequest): void {
  ticket.warranty_overridden = false
  ticket.override_reason = null
  if (ticket.in_warranty === null) {
    ticket.in_warranty = request.inWarranty === true
    return
  }
  if (request.inWarranty === null || request.inWarranty === ticket.in_warranty) {
    return
  }
  if (isBlank(request.overrideReason)) {
    throw new AppException('WARRANTY_OVERRIDE_REASON_REQUIRED')
  }
  ticket.in_warranty = request.inWarranty
  ticket.warranty_overridden = true
  ticket.override_reason = optionalText(request.overrideReason, 'Lý do', MAX_NOTE)
}

async function generateCode(time: string): Promise<string> {
  const prefix = 'BH' + time.substring(2, 10).replaceAll('-', '')
  const row = await findOne('SELECT COUNT(*) AS total FROM warranty_ticket WHERE ticket_code LIKE ?', [prefix + '%'])
  const next = (row?.total ?? 0) + 1
  return prefix + String(next).padStart(3, '0')
}

async function saveHistory(ticketId: number, from: WarrantyStatus | null, to: WarrantyStatus, note: string | null, actor: Row, time: string): Promise<void> {
  await insert('warranty_status_history', {
    ticket_id: ticketId,
    from_status: from,
    to_status: to,
    note: note,
    changed_by: actor.user_name,
    changed_at: time,
  })
}

export async function createTicket(actor: Row, body: any) {
  const request = readTicketRequest(body)
  return await transaction(async () => {
    const time = now()
    const ticket = await createEmptyTicket(request)
    await fillTypedInfo(ticket, request)
    checkRequiredInfo(ticket)
    applyWarrantyDecision(ticket, request)
    ticket.ticket_code = await generateCode(time)
    ticket.status = 'RECEIVED'
    ticket.created_by = actor.user_id
    ticket.received_at = time
    ticket.updated_at = time
    const id = await insert('warranty_ticket', ticket)
    await saveHistory(id, null, 'RECEIVED', RECEIVED_NOTE, actor, time)
    return await getTicket(id)
  })
}

function checkTechnicianMove(from: WarrantyStatus, target: WarrantyStatus, request: StatusRequest, note: string | null): void {
  if (!technicianCanMoveWarranty(from, target)) {
    throw new AppException('WARRANTY_ROLE_FORBIDDEN')
  }
  if (target === 'DONE' && parseWarrantyResolution(request.resolution) === 'REFUNDED') {
    throw new AppException('WARRANTY_ROLE_FORBIDDEN')
  }
  if (target !== 'CHECKING' && note === null) {
    throw new AppException('WARRANTY_NOTE_REQUIRED')
  }
}

async function applySentToVendor(ticket: Row, request: StatusRequest): Promise<void> {
  if (request.supplierId === null) {
    throw new AppException('WARRANTY_SUPPLIER_REQUIRED')
  }
  const supplier = await findOne('SELECT supplier_id FROM supplier WHERE supplier_id = ?', [request.supplierId])
  if (supplier === null) {
    throw new AppException('SUPPLIER_NOT_FOUND')
  }
  ticket.supplier_id = supplier.supplier_id
  ticket.expected_return_date = request.expectedReturnDate
}

async function refundCustomer(ticket: Row, request: StatusRequest, actor: Row): Promise<void> {
  if (request.refundAmount === null || request.refundAmount <= 0) {
    throw new AppException('WARRANTY_RESOLUTION_INVALID')
  }
  if (ticket.order_id === null) {
    throw new AppException('WARRANTY_REFUND_NEEDS_ORDER')
  }
  if (request.refundMethod === null) {
    throw new AppException('WARRANTY_REFUND_METHOD_REQUIRED')
  }
  const receipt = {
    type: 'REFUND' as const,
    method: request.refundMethod,
    amount: request.refundAmount,
    note: 'Hoàn tiền bảo hành phiếu ' + ticket.ticket_code,
  }
  await createReceipt(ticket.order_id, receipt, actor.email)
  ticket.refund_amount = request.refundAmount
}

async function takeReplacementFromStock(ticket: Row, actor: Row): Promise<void> {
  if (ticket.product_id === null) {
    throw new AppException('WARRANTY_RESOLUTION_INVALID')
  }
  const reason = 'Đổi hàng bảo hành phiếu ' + ticket.ticket_code
  const taken = await decrease(ticket.product_id, 1, 'WARRANTY_REPLACE', 'WARRANTY', ticket.ticket_id, actor.email, reason)
  if (!taken) {
    throw new AppException('WARRANTY_STOCK_NOT_ENOUGH')
  }
}

async function applyDone(ticket: Row, request: StatusRequest, note: string | null, actor: Row): Promise<void> {
  const resolution = parseWarrantyResolution(request.resolution)
  if (resolution === null) {
    throw new AppException('WARRANTY_RESOLUTION_INVALID')
  }
  if (resolution === 'REFUNDED') {
    await refundCustomer(ticket, request, actor)
  }
  if (resolution === 'REPLACED_FROM_STOCK') {
    await takeReplacementFromStock(ticket, actor)
  }
  ticket.resolution = resolution
  ticket.resolution_note = note
}

async function applyTarget(ticket: Row, target: WarrantyStatus, request: StatusRequest, note: string | null, actor: Row, time: string): Promise<void> {
  if (target === 'SENT_TO_VENDOR') {
    await applySentToVendor(ticket, request)
  } else if (target === 'DONE') {
    await applyDone(ticket, request, note, actor)
  } else if (target === 'REJECTED') {
    if (note === null) {
      throw new AppException('WARRANTY_NOTE_REQUIRED')
    }
    ticket.reject_reason = note
  } else if (target === 'RETURNED') {
    ticket.returned_at = time
  }
}

export async function changeStatus(id: number, actor: Row, body: any) {
  const request = readStatusRequest(body)
  return await transaction(async () => {
    await lockRow('warranty_ticket', 'ticket_id', id)
    const ticket = await findTicket(id)
    if (request.status === null || isBlank(request.status)) {
      throw new AppException('WARRANTY_STATUS_INVALID')
    }
    const from: WarrantyStatus = ticket.status
    const target = parseWarrantyStatus(request.status)
    if (target === null || !canMoveWarranty(from, target)) {
      throw new AppException('WARRANTY_STATUS_INVALID')
    }
    const note = optionalText(request.note, 'Ghi chú', MAX_NOTE)
    if (actor.role === 'TECHNICIAN') {
      checkTechnicianMove(from, target, request, note)
    }
    const time = now()
    await applyTarget(ticket, target, request, note, actor, time)
    await execute(
      `UPDATE warranty_ticket SET status = ?, supplier_id = ?, expected_return_date = ?, resolution = ?, resolution_note = ?,
       refund_amount = ?, reject_reason = ?, returned_at = ?, updated_at = ? WHERE ticket_id = ?`,
      [
        target,
        ticket.supplier_id,
        ticket.expected_return_date,
        ticket.resolution,
        ticket.resolution_note,
        ticket.refund_amount,
        ticket.reject_reason,
        ticket.returned_at,
        time,
        id,
      ],
    )
    await saveHistory(id, from, target, note, actor, time)
    return await getTicket(id)
  })
}

export async function listTicketsOfMyOrder(user: Row, orderId: number) {
  const order = await findOne('SELECT user_id FROM orders WHERE order_id = ?', [orderId])
  if (order === null || order.user_id !== user.user_id) {
    throw new AppException('ORDER_NOT_FOUND')
  }
  const tickets = await findAll(TICKET_SQL + ' WHERE t.order_id = ? ORDER BY t.ticket_id DESC', [orderId])
  const result = []
  for (const ticket of tickets) {
    result.push(toCustomerDTO(ticket, await findHistories(ticket.ticket_id)))
  }
  return result
}

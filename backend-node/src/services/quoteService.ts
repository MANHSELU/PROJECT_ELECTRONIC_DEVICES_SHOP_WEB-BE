import { randomUUID } from 'node:crypto'
import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addDays, now, toDateText, toDateTimeText } from '../utils/dates.ts'
import {
  isBlank,
  MAX_LINE_TEXT,
  MAX_LINES,
  MAX_NAME,
  MAX_NOTE,
  MAX_SALE_QUANTITY,
  MAX_WARRANTY_MONTHS,
  MIN_NAME,
  optionalText,
  requirePhone,
  requirePositiveMoney,
  requireQuantity,
  requireText,
  requireTotal,
} from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'
import { getUnitPrice } from '../utils/price.ts'
import type { Tier } from '../utils/price.ts'
import { isQuoteExpired, toPublicQuoteDTO, toQuoteDTO, toQuoteSummaryDTO } from './quoteMapper.ts'

const DEFAULT_VALID_DAYS = 3
const MAX_VALID_DAYS = 90
const QUOTE_STATUSES = ['DRAFT', 'SENT', 'ORDERED', 'EXPIRED', 'CANCELLED']

export interface QuoteLineRequest {
  lineType: 'STOCK' | 'CUSTOM' | null
  productId: number | null
  name: string | null
  spec: string | null
  quantity: number | null
  unitPrice: number | null
  warrantyMonths: number | null
  note: string | null
}

export interface QuoteRequest {
  customerId: number | null
  customerName: string | null
  customerPhone: string | null
  customerNote: string | null
  validUntil: string | null
  note: string | null
  lines: (QuoteLineRequest | null)[] | null
}

export async function expireOverdueQuotes(): Promise<void> {
  await execute("UPDATE quote SET status = 'EXPIRED' WHERE status = 'SENT' AND valid_until < ?", [now()])
}

async function findQuote(id: number): Promise<Row> {
  const quote = await findOne('SELECT q.*, u.user_name AS creator_name FROM quote q LEFT JOIN users u ON u.user_id = q.created_by WHERE q.quote_id = ?', [id])
  if (quote === null) {
    throw new AppException('QUOTE_NOT_FOUND')
  }
  return quote
}

async function findLines(quoteId: number): Promise<Row[]> {
  return await findAll(
    'SELECT l.*, p.sku, p.quantity AS stock_quantity FROM quote_line l LEFT JOIN products p ON p.product_id = l.product_id' +
      ' WHERE l.quote_id = ? ORDER BY l.sort_order ASC, l.quote_line_id ASC',
    [quoteId],
  )
}

async function loadQuoteDTO(id: number) {
  return await toQuoteDTO(await findQuote(id), await findLines(id))
}

function parseStatus(status: string | null): string | null {
  if (status === null || isBlank(status)) {
    return null
  }
  const value = status.trim().toUpperCase()
  if (!QUOTE_STATUSES.includes(value)) {
    throw new AppException('QUOTE_FILTER_INVALID')
  }
  return value
}

export async function listQuotes(status: string | null, keyword: string | null, page: number, size: number) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('QUOTE_PAGING_INVALID')
  }
  const statusFilter = parseStatus(status)
  let where = ' WHERE 1 = 1'
  const params: unknown[] = []
  if (statusFilter !== null) {
    where += ' AND q.status = ?'
    params.push(statusFilter)
  }
  if (keyword !== null && !isBlank(keyword)) {
    const like = '%' + keyword.trim() + '%'
    where += ' AND (q.quote_code LIKE ? OR q.customer_name LIKE ? OR q.customer_phone LIKE ?)'
    params.push(like, like, like)
  }
  await expireOverdueQuotes()
  const quotes = await findAll(
    'SELECT q.*, u.user_name AS creator_name FROM quote q LEFT JOIN users u ON u.user_id = q.created_by' + where + ' ORDER BY q.quote_id DESC LIMIT ? OFFSET ?',
    [...params, size, page * size],
  )
  const count = await findOne('SELECT COUNT(*) AS total FROM quote q' + where, params)
  return toPage(quotes.map(toQuoteSummaryDTO), page, size, count!.total)
}

export async function getQuote(id: number) {
  await expireOverdueQuotes()
  return await loadQuoteDTO(id)
}

export async function createQuote(actorEmail: string, request: QuoteRequest) {
  return await transaction(async () => {
    const customerName = checkCustomerName(request.customerName)
    const customerPhone = requirePhone(request.customerPhone)
    const customerNote = optionalText(request.customerNote, 'Nhu cầu của khách', MAX_NOTE)
    const note = optionalText(request.note, 'Ghi chú nội bộ', MAX_NOTE)
    if (request.lines === null || request.lines.length === 0) {
      throw new AppException('QUOTE_INFO_INVALID')
    }
    const current = new Date()
    let validUntil = request.validUntil
    if (validUntil === null) {
      validUntil = toDateTimeText(addDays(current, DEFAULT_VALID_DAYS))
    } else {
      checkValidUntil(validUntil, current)
    }
    const lines = await buildLines(request.lines, [])
    const quoteCode = await generateQuoteCode(current)
    const customerId = await findCustomerId(request.customerId)
    const actor = await findOne('SELECT user_id FROM users WHERE email = ?', [actorEmail])
    const id = await insert('quote', {
      quote_code: quoteCode,
      customer_id: customerId,
      customer_name: customerName,
      customer_phone: customerPhone,
      customer_note: customerNote,
      note: note,
      created_by: actor === null ? null : actor.user_id,
      status: 'DRAFT',
      valid_until: validUntil,
      share_token: randomUUID(),
      subtotal: sumLines(lines),
      created_at: toDateTimeText(current),
      updated_at: toDateTimeText(current),
    })
    await saveLines(id, lines)
    return await loadQuoteDTO(id)
  })
}

export async function updateQuote(id: number, request: QuoteRequest) {
  return await transaction(async () => {
    await expireOverdueQuotes()
    const quote = await findQuote(id)
    if (quote.status === 'ORDERED' || quote.status === 'CANCELLED') {
      throw new AppException('QUOTE_NOT_EDITABLE')
    }
    const current = new Date()
    const data: Row = { updated_at: toDateTimeText(current) }
    if (request.validUntil !== null) {
      checkValidUntil(request.validUntil, current)
    }
    if (quote.status === 'EXPIRED' && request.validUntil === null) {
      throw new AppException('QUOTE_EXPIRED_NEED_EXTEND')
    }
    if (request.customerName !== null) {
      data.customer_name = checkCustomerName(request.customerName)
      data.customer_id = await findCustomerId(request.customerId)
    }
    if (request.customerPhone !== null) {
      data.customer_phone = requirePhone(request.customerPhone)
    }
    if (request.customerNote !== null) {
      data.customer_note = optionalText(request.customerNote, 'Nhu cầu của khách', MAX_NOTE)
    }
    if (request.note !== null) {
      data.note = optionalText(request.note, 'Ghi chú nội bộ', MAX_NOTE)
    }
    if (request.validUntil !== null) {
      data.valid_until = request.validUntil
      if (quote.status === 'EXPIRED') {
        data.status = 'SENT'
      }
    }
    if (request.lines !== null) {
      if (request.lines.length === 0) {
        throw new AppException('QUOTE_INFO_INVALID')
      }
      const lines = await buildLines(request.lines, await findLines(id))
      await execute('DELETE FROM quote_line WHERE quote_id = ?', [id])
      await saveLines(id, lines)
      data.subtotal = sumLines(lines)
    }
    await execute('UPDATE quote SET ? WHERE quote_id = ?', [data, id])
    return await loadQuoteDTO(id)
  })
}

async function changeStatus(id: number, status: string): Promise<void> {
  await execute('UPDATE quote SET status = ?, updated_at = ? WHERE quote_id = ?', [status, now(), id])
}

export async function sendQuote(id: number) {
  return await transaction(async () => {
    const quote = await findQuote(id)
    if (quote.status !== 'DRAFT') {
      throw new AppException('QUOTE_STATUS_INVALID')
    }
    if (quote.valid_until === null || new Date(quote.valid_until) <= new Date()) {
      throw new AppException('QUOTE_VALID_UNTIL_INVALID')
    }
    await changeStatus(id, 'SENT')
    return await loadQuoteDTO(id)
  })
}

export async function cancelQuote(id: number) {
  return await transaction(async () => {
    const quote = await findQuote(id)
    if (quote.status === 'ORDERED' || quote.status === 'CANCELLED') {
      throw new AppException('QUOTE_STATUS_INVALID')
    }
    await changeStatus(id, 'CANCELLED')
    return await loadQuoteDTO(id)
  })
}

export async function viewQuote(shareToken: string) {
  if (isBlank(shareToken)) {
    throw new AppException('QUOTE_NOT_FOUND')
  }
  await expireOverdueQuotes()
  const quote = await findOne('SELECT * FROM quote WHERE share_token = ?', [shareToken])
  if (quote === null || quote.status === 'DRAFT') {
    throw new AppException('QUOTE_NOT_FOUND')
  }
  return await toPublicQuoteDTO(quote, await findLines(quote.quote_id))
}

export async function markOrdered(quoteId: number): Promise<void> {
  const quote = await findQuote(quoteId)
  if (quote.status !== 'DRAFT' && quote.status !== 'SENT') {
    throw new AppException('QUOTE_CANNOT_ORDER')
  }
  if (isQuoteExpired(quote)) {
    throw new AppException('QUOTE_CANNOT_ORDER')
  }
  await changeStatus(quoteId, 'ORDERED')
}

async function findCustomerId(customerId: number | null): Promise<number | null> {
  if (customerId === null) {
    return null
  }
  const customer = await findOne('SELECT user_id FROM users WHERE user_id = ?', [customerId])
  if (customer === null) {
    throw new AppException('QUOTE_CUSTOMER_NOT_FOUND')
  }
  return customer.user_id
}

function checkCustomerName(name: string | null): string {
  return requireText(name, 'Tên khách hàng', MIN_NAME, MAX_NAME)
}

function checkValidUntil(validUntil: string, current: Date): void {
  const date = new Date(validUntil)
  if (date <= current || date > addDays(current, MAX_VALID_DAYS)) {
    throw new AppException('QUOTE_VALID_UNTIL_INVALID')
  }
}

async function buildLines(requests: (QuoteLineRequest | null)[], oldLines: Row[]): Promise<Row[]> {
  if (requests.length > MAX_LINES) {
    throw new AppException('INPUT_INVALID', 'Một báo giá tối đa ' + MAX_LINES + ' dòng')
  }
  const lines: Row[] = []
  const productIds: number[] = []
  for (const request of requests) {
    const line = await buildLine(request, oldLines)
    if (line.product_id !== null) {
      if (productIds.includes(line.product_id)) {
        throw new AppException('INPUT_INVALID', 'Sản phẩm ' + line.name + ' bị trùng dòng, hãy gộp số lượng')
      }
      productIds.push(line.product_id)
    }
    line.sort_order = lines.length
    lines.push(line)
  }
  requireTotal(sumLines(lines))
  return lines
}

async function buildLine(request: QuoteLineRequest | null, oldLines: Row[]): Promise<Row> {
  if (request === null || request.lineType === null) {
    throw new AppException('QUOTE_LINE_INVALID')
  }
  const quantity = requireQuantity(request.quantity, MAX_SALE_QUANTITY, 'Số lượng')
  const line: Row = {
    line_type: request.lineType,
    quantity: quantity,
    spec: optionalText(request.spec, 'Thông số', MAX_NOTE),
    note: optionalText(request.note, 'Ghi chú dòng', MAX_NOTE),
  }
  const name = optionalText(request.name, 'Tên hàng', MAX_LINE_TEXT)
  if (request.lineType === 'STOCK') {
    await fillStockLine(line, request.productId, name, oldLines)
    return line
  }
  if (name === null) {
    throw new AppException('QUOTE_LINE_INVALID')
  }
  requirePositiveMoney(request.unitPrice, 'Đơn giá')
  const warranty = request.warrantyMonths
  if (warranty !== null && (warranty < 0 || warranty > MAX_WARRANTY_MONTHS)) {
    throw new AppException('INPUT_INVALID', 'Bảo hành phải từ 0 đến 120 tháng')
  }
  line.product_id = null
  line.name = name
  line.unit_price = request.unitPrice
  line.warranty_months = warranty
  return line
}

async function fillStockLine(line: Row, productId: number | null, name: string | null, oldLines: Row[]): Promise<void> {
  if (productId === null) {
    throw new AppException('QUOTE_LINE_INVALID')
  }
  const product = await findOne('SELECT * FROM products WHERE product_id = ?', [productId])
  if (product === null) {
    throw new AppException('PRODUCT_NOT_FOUND')
  }
  const oldLine = oldLines.find((item) => item.product_id === productId)
  if (oldLine === undefined && !product.is_active) {
    throw new AppException('INPUT_INVALID', 'Sản phẩm ' + product.product_name + ' đang bị ẩn, không báo giá được')
  }
  line.product_id = productId
  line.name = name ?? product.product_name
  line.warranty_months = product.warranty_months
  if (oldLine !== undefined && oldLine.quantity === line.quantity) {
    line.unit_price = oldLine.unit_price
    return
  }
  const tiers = await findAll('SELECT * FROM price_tier WHERE product_id = ? ORDER BY min_qty ASC', [productId])
  line.unit_price = getUnitPrice(product.product_price, line.quantity, tiers as Tier[])
}

async function saveLines(quoteId: number, lines: Row[]): Promise<void> {
  for (const line of lines) {
    await insert('quote_line', { ...line, quote_id: quoteId })
  }
}

function sumLines(lines: Row[]): number {
  let total = 0
  for (const line of lines) {
    total += line.unit_price * line.quantity
  }
  return total
}

async function generateQuoteCode(date: Date): Promise<string> {
  const prefix = 'BG' + toDateText(date).replaceAll('-', '') + '-'
  const count = await findOne('SELECT COUNT(*) AS total FROM quote WHERE quote_code LIKE ?', [prefix + '%'])
  return prefix + String(count!.total + 1).padStart(4, '0')
}

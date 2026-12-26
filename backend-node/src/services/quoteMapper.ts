import type { Row } from '../db.ts'
import { getFirstImageUrl } from './imageService.ts'

export function isQuoteExpired(quote: Row): boolean {
  if (quote.status === 'EXPIRED') {
    return true
  }
  if (quote.status === 'ORDERED' || quote.status === 'CANCELLED' || quote.valid_until === null) {
    return false
  }
  return new Date(quote.valid_until) < new Date()
}

function getShownStatus(quote: Row): string {
  if (quote.status === 'SENT' && isQuoteExpired(quote)) {
    return 'EXPIRED'
  }
  return quote.status
}

function getAvailability(line: Row): string {
  if (line.line_type === 'CUSTOM' || line.product_id === null) {
    return 'CUSTOM'
  }
  if (line.stock_quantity >= line.quantity) {
    return 'IN_STOCK'
  }
  return 'NEED_ORDER'
}

async function toPublicLineDTO(line: Row) {
  return {
    lineType: line.line_type,
    productId: line.product_id,
    name: line.name,
    spec: line.spec,
    quantity: line.quantity,
    unitPrice: line.unit_price,
    lineTotal: (line.unit_price ?? 0) * line.quantity,
    warrantyMonths: line.warranty_months,
    note: line.note,
    availability: getAvailability(line),
    imageUrl: await getFirstImageUrl(line.product_id),
  }
}

export async function toQuoteDTO(quote: Row, lines: Row[]) {
  const lineDTOs = []
  for (const line of lines) {
    lineDTOs.push({ id: line.quote_line_id, sku: line.sku, stockQuantity: line.stock_quantity, ...(await toPublicLineDTO(line)) })
  }
  return {
    id: quote.quote_id,
    quoteCode: quote.quote_code,
    customerId: quote.customer_id,
    customerName: quote.customer_name,
    customerPhone: quote.customer_phone,
    customerNote: quote.customer_note,
    status: getShownStatus(quote),
    expired: isQuoteExpired(quote),
    validUntil: quote.valid_until,
    shareToken: quote.share_token,
    note: quote.note,
    subtotal: quote.subtotal,
    createdBy: quote.creator_name,
    createdAt: quote.created_at,
    updatedAt: quote.updated_at,
    lines: lineDTOs,
  }
}

export function toQuoteSummaryDTO(quote: Row) {
  return {
    id: quote.quote_id,
    quoteCode: quote.quote_code,
    customerName: quote.customer_name,
    customerPhone: quote.customer_phone,
    status: getShownStatus(quote),
    subtotal: quote.subtotal,
    validUntil: quote.valid_until,
    createdBy: quote.creator_name,
    createdAt: quote.created_at,
  }
}

export async function toPublicQuoteDTO(quote: Row, lines: Row[]) {
  const lineDTOs = []
  for (const line of lines) {
    lineDTOs.push(await toPublicLineDTO(line))
  }
  return {
    quoteCode: quote.quote_code,
    customerName: quote.customer_name,
    customerPhone: quote.customer_phone,
    customerNote: quote.customer_note,
    status: getShownStatus(quote),
    expired: isQuoteExpired(quote),
    validUntil: quote.valid_until,
    subtotal: quote.subtotal,
    createdAt: quote.created_at,
    updatedAt: quote.updated_at,
    lines: lineDTOs,
  }
}

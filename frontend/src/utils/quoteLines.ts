import type { QuoteFormLine } from '../types/quote'

export function getFormLineAvailability(line: QuoteFormLine): string {
  if (line.lineType === 'CUSTOM' || line.productId === null) {
    return 'CUSTOM'
  }
  const quantity = Number(line.quantity)
  if (line.stockQuantity !== null && line.stockQuantity >= quantity) {
    return 'IN_STOCK'
  }
  return 'NEED_ORDER'
}

export function getFormLineUnitPrice(line: QuoteFormLine): number {
  if (line.unitPrice.trim() !== '') {
    const price = Number(line.unitPrice)
    if (isNaN(price)) {
      return 0
    }
    return price
  }
  if (line.basePrice !== null) {
    return line.basePrice
  }
  return 0
}

export function getFormLineTotal(line: QuoteFormLine): number {
  const quantity = Number(line.quantity)
  if (isNaN(quantity)) {
    return 0
  }
  return quantity * getFormLineUnitPrice(line)
}

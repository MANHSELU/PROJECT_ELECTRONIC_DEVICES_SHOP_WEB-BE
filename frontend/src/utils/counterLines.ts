import type { CounterFormLine } from '../types/counterOrder'

export function toNumber(text: string): number {
  if (text.trim() === '') {
    return 0
  }
  const value = Number(text)
  if (isNaN(value)) {
    return 0
  }
  return value
}

export function getCounterLineTotal(line: CounterFormLine): number {
  return toNumber(line.quantity) * toNumber(line.unitPrice)
}

export function getCounterSubtotal(lines: CounterFormLine[]): number {
  let total = 0
  for (let i = 0; i < lines.length; i++) {
    total = total + getCounterLineTotal(lines[i])
  }
  return total
}

export function getShortage(line: CounterFormLine): number {
  if (line.lineType !== 'STOCK' || line.stockQuantity === null) {
    return 0
  }
  const quantity = toNumber(line.quantity)
  if (quantity <= line.stockQuantity) {
    return 0
  }
  let stock = line.stockQuantity
  if (stock < 0) {
    stock = 0
  }
  return quantity - stock
}

import type { PaymentReceipt, ReceiptMethod, ReceiptType } from '../types/cash'
import { formatPrice } from './formatPrice'

export function getReceiptTypeLabel(type: ReceiptType): string {
  if (type === 'DEPOSIT') {
    return 'Tiền cọc'
  }
  if (type === 'COLLECT') {
    return 'Thu tiền'
  }
  return 'Hoàn tiền'
}

export function getReceiptMethodLabel(method: ReceiptMethod): string {
  if (method === 'CASH') {
    return 'Tiền mặt'
  }
  return 'Chuyển khoản'
}

export function getReceiptTitle(receipt: PaymentReceipt): string {
  if (receipt.type === 'REFUND') {
    return 'Phiếu chi'
  }
  return 'Phiếu thu'
}

export function getReceiptAmountClass(receipt: PaymentReceipt): string {
  if (receipt.cancelled) {
    return 'font-mono text-muted line-through'
  }
  if (receipt.type === 'REFUND') {
    return 'font-mono text-danger'
  }
  return 'font-mono text-success'
}

export function getSignedAmount(receipt: PaymentReceipt): number {
  if (receipt.type === 'REFUND') {
    return -receipt.amount
  }
  return receipt.amount
}

export function readReceiptMethod(value: string): ReceiptMethod {
  if (value === 'BANK_TRANSFER') {
    return 'BANK_TRANSFER'
  }
  return 'CASH'
}

export function formatClock(value: string): string {
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return value
  }
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return hour + ':' + minute
}

export function numberOrZero(value: number | null | undefined): number {
  if (value === null || value === undefined) {
    return 0
  }
  return value
}

export function formatSignedPrice(value: number): string {
  if (value < 0) {
    return '-' + formatPrice(-value)
  }
  return formatPrice(value)
}

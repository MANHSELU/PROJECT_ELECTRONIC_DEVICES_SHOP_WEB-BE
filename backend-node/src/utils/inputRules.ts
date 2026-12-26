import { AppException } from '../errors/AppException.ts'
import { isValidPhone } from './orderStatusRules.ts'

export const MAX_NAME = 100
export const MAX_LINE_TEXT = 255
export const MAX_NOTE = 1000
export const MIN_NAME = 2
export const MIN_ADDRESS = 10
export const MAX_SALE_QUANTITY = 999
export const MAX_LINES = 100
export const MAX_WARRANTY_MONTHS = 120
export const MAX_STOCK = 100000
export const MAX_RECEIPT_QUANTITY = 10000
export const MAX_USAGE_LIMIT = 100000
export const MAX_MONEY = 1000000000
export const MAX_TOTAL = 10000000000
export const MAX_SHIPPING_FEE = 10000000

type Text = string | null | undefined
type Amount = number | null | undefined

function invalid(message: string): AppException {
  return new AppException('INPUT_INVALID', message)
}

export function isBlank(value: Text): boolean {
  return value === null || value === undefined || value.trim() === ''
}

export function trimOrNull(value: Text): string | null {
  if (value === null || value === undefined || value.trim() === '') {
    return null
  }
  return value.trim()
}

export function requireText(value: Text, label: string, min: number, max: number): string {
  const text = (value ?? '').trim()
  if (text.length < min || text.length > max) {
    throw invalid(label + ' phải từ ' + min + ' đến ' + max + ' ký tự')
  }
  return text
}

export function optionalText(value: Text, label: string, max: number): string | null {
  const text = trimOrNull(value)
  if (text !== null && text.length > max) {
    throw invalid(label + ' tối đa ' + max + ' ký tự')
  }
  return text
}

export function requirePhone(value: Text): string {
  const phone = (value ?? '').replace(/\s/g, '')
  if (!isValidPhone(phone)) {
    throw new AppException('INVALID_PHONE')
  }
  return phone
}

export function requireQuantity(value: Amount, max: number, label: string): number {
  if (value === null || value === undefined || value < 1 || value > max) {
    throw invalid(label + ' phải từ 1 đến ' + max)
  }
  return value
}

function isWholeMoney(value: Amount, max: number): boolean {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max
}

export function requireMoney(value: Amount, label: string): void {
  if (!isWholeMoney(value, MAX_MONEY)) {
    throw invalid(label + ' phải là số tiền nguyên từ 0 đến 1 tỷ đồng')
  }
}

export function requireBigMoney(value: Amount, label: string): void {
  if (!isWholeMoney(value, MAX_TOTAL)) {
    throw invalid(label + ' phải là số tiền nguyên từ 0 đến 10 tỷ đồng')
  }
}

export function requirePositiveMoney(value: Amount, label: string): void {
  requireMoney(value, label)
  if (value === 0) {
    throw invalid(label + ' phải lớn hơn 0')
  }
}

export function requireTotal(value: number): void {
  if (value > MAX_TOTAL) {
    throw invalid('Tổng tiền một phiếu tối đa 10 tỷ đồng')
  }
}

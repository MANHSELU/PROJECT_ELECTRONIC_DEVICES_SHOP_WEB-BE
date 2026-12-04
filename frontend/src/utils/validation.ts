export const MAX_NOTE = 1000
export const MAX_SALE_QUANTITY = 999
export const MAX_LINES = 100
export const MAX_WARRANTY_MONTHS = 120
export const MAX_MONEY = 1000000000
export const MAX_SHIPPING_FEE = 10000000
export const MAX_VALID_DAYS = 90
export const MAX_STOCK = 100000
export const MAX_RECEIPT_QUANTITY = 10000
export const MAX_USAGE_LIMIT = 100000
export const MAX_TOTAL = 10000000000

export function checkRequiredText(value: string, label: string, min: number, max: number): string {
  const length = value.trim().length
  if (length === 0) {
    return 'Hãy nhập ' + label.toLowerCase()
  }
  if (length < min || length > max) {
    return label + ' phải từ ' + min + ' đến ' + max + ' ký tự'
  }
  return ''
}

export function checkText(value: string, label: string, max: number): string {
  if (value.trim().length > max) {
    return label + ' tối đa ' + max + ' ký tự'
  }
  return ''
}

export function checkName(value: string, label: string): string {
  return checkRequiredText(value, label, 2, 100)
}

export function checkPhone(value: string): string {
  const phone = value.replace(/\s/g, '')
  if (phone === '') {
    return 'Hãy nhập số điện thoại'
  }
  if (!/^0\d{9}$/.test(phone)) {
    return 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0'
  }
  return ''
}

export function checkQuantity(value: string): string {
  const quantity = Number(value)
  if (value.trim() === '' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_SALE_QUANTITY) {
    return 'Từ 1 đến ' + MAX_SALE_QUANTITY
  }
  return ''
}

export function checkPrice(value: string): string {
  const price = Number(value)
  if (value.trim() === '' || !Number.isInteger(price) || price <= 0 || price > MAX_MONEY) {
    return 'Số nguyên từ 1 đến 1 tỷ'
  }
  return ''
}

export function checkMoney(value: string, label: string, max: number): string {
  if (value.trim() === '') {
    return ''
  }
  const amount = Number(value)
  if (!Number.isInteger(amount) || amount < 0 || amount > max) {
    return label + ' phải là số nguyên từ 0 đến ' + max.toLocaleString('vi-VN')
  }
  return ''
}

export function checkWholeNumber(value: string, min: number, max: number): string {
  const amount = Number(value)
  if (value.trim() === '' || !Number.isInteger(amount) || amount < min || amount > max) {
    return 'Số nguyên từ ' + min.toLocaleString('vi-VN') + ' đến ' + max.toLocaleString('vi-VN')
  }
  return ''
}

export function checkOptionalPhone(value: string): string {
  if (value.trim() === '') {
    return ''
  }
  return checkPhone(value)
}

export function checkAddress(value: string): string {
  return checkRequiredText(value, 'Địa chỉ', 10, 255)
}

export function checkEmail(value: string): string {
  const email = value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Email không hợp lệ'
  }
  return checkText(email, 'Email', 100)
}

export function checkWarranty(value: string): string {
  if (value.trim() === '') {
    return ''
  }
  const months = Number(value)
  if (!Number.isInteger(months) || months < 0 || months > MAX_WARRANTY_MONTHS) {
    return 'Từ 0 đến ' + MAX_WARRANTY_MONTHS
  }
  return ''
}

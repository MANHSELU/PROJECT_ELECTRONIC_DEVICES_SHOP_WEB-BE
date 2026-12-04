import type { AdminSettings } from '../types/extras'
import { formatPrice } from './formatPrice'
import { checkMoney, MAX_MONEY, MAX_SHIPPING_FEE } from './validation'

export interface SettingsForm {
  shippingFee: string
  freeShipThreshold: string
  lowStockThreshold: string
  bankName: string
  bankAccount: string
  bankOwner: string
}

export const EMPTY_SETTINGS_FORM: SettingsForm = {
  shippingFee: '',
  freeShipThreshold: '',
  lowStockThreshold: '',
  bankName: '',
  bankAccount: '',
  bankOwner: '',
}

export function toSettingsForm(data: AdminSettings): SettingsForm {
  return {
    shippingFee: String(data.shippingFee),
    freeShipThreshold: String(data.freeShipThreshold),
    lowStockThreshold: String(data.lowStockThreshold),
    bankName: data.bank.name,
    bankAccount: data.bank.account,
    bankOwner: data.bank.owner,
  }
}

export function toSettingsData(form: SettingsForm): AdminSettings {
  return {
    shippingFee: Number(form.shippingFee),
    freeShipThreshold: Number(form.freeShipThreshold),
    lowStockThreshold: Number(form.lowStockThreshold),
    bank: { name: form.bankName, account: form.bankAccount, owner: form.bankOwner },
  }
}

export function isSameSettings(first: SettingsForm, second: SettingsForm): boolean {
  return (
    first.shippingFee === second.shippingFee &&
    first.freeShipThreshold === second.freeShipThreshold &&
    first.lowStockThreshold === second.lowStockThreshold &&
    first.bankName === second.bankName &&
    first.bankAccount === second.bankAccount &&
    first.bankOwner === second.bankOwner
  )
}

function isValidAmount(text: string): boolean {
  return text.trim() !== '' && Number(text) >= 0
}

export function checkSettingsForm(form: SettingsForm): string {
  if (!isValidAmount(form.shippingFee)) {
    return 'Phí vận chuyển phải là số không âm'
  }
  if (!isValidAmount(form.freeShipThreshold)) {
    return 'Mức miễn phí vận chuyển phải là số không âm'
  }
  if (!isValidAmount(form.lowStockThreshold) || !Number.isInteger(Number(form.lowStockThreshold))) {
    return 'Ngưỡng sắp hết hàng phải là số nguyên không âm'
  }
  if (checkMoney(form.shippingFee, 'Phí vận chuyển', MAX_SHIPPING_FEE) !== '') {
    return checkMoney(form.shippingFee, 'Phí vận chuyển', MAX_SHIPPING_FEE)
  }
  if (checkMoney(form.freeShipThreshold, 'Mức miễn phí vận chuyển', MAX_MONEY) !== '') {
    return checkMoney(form.freeShipThreshold, 'Mức miễn phí vận chuyển', MAX_MONEY)
  }
  if (Number(form.lowStockThreshold) > 1000) {
    return 'Ngưỡng sắp hết hàng tối đa 1000'
  }
  if (form.bankAccount.trim() !== '' && !/^\d{1,30}$/.test(form.bankAccount.trim())) {
    return 'Số tài khoản chỉ gồm chữ số, tối đa 30 số'
  }
  return ''
}

export function getMoneyPreview(text: string): string {
  if (!isValidAmount(text)) {
    return ''
  }
  return formatPrice(Number(text))
}

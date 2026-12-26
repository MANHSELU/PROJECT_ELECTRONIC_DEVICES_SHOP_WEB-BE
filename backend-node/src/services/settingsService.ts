import { config } from '../config.ts'
import { execute, findOne, transaction } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { MAX_NAME, MAX_SHIPPING_FEE, optionalText, requireMoney } from '../utils/inputRules.ts'

const SHIPPING_FEE = 'shippingFee'
const FREE_SHIP = 'freeShipThreshold'
const LOW_STOCK = 'lowStockThreshold'
const BANK_NAME = 'bankName'
const BANK_ACCOUNT = 'bankAccount'
const BANK_OWNER = 'bankOwner'

export interface BankRequest {
  name?: string | null
  account?: string | null
  owner?: string | null
}

export interface SettingsRequest {
  shippingFee: number | null
  freeShipThreshold: number | null
  lowStockThreshold: number | null
  bank: BankRequest | null
}

async function readText(key: string, defaultValue: string): Promise<string> {
  const setting = await findOne('SELECT setting_value FROM settings WHERE setting_key = ?', [key])
  if (setting === null || setting.setting_value === null) {
    return defaultValue
  }
  return setting.setting_value
}

async function readNumber(key: string, defaultValue: number): Promise<number> {
  const text = await readText(key, '')
  if (text.trim() === '' || Number.isNaN(Number(text))) {
    return defaultValue
  }
  return Number(text)
}

export async function getShippingFee(): Promise<number> {
  return await readNumber(SHIPPING_FEE, config.shop.shippingFee)
}

export async function getFreeShipThreshold(): Promise<number> {
  return await readNumber(FREE_SHIP, config.shop.freeShipThreshold)
}

export async function getLowStockThreshold(): Promise<number> {
  return await readNumber(LOW_STOCK, config.shop.lowStockThreshold)
}

export async function getBank(): Promise<{ name: string; account: string; owner: string }> {
  return {
    name: await readText(BANK_NAME, config.shop.bankName),
    account: await readText(BANK_ACCOUNT, config.shop.bankAccount),
    owner: await readText(BANK_OWNER, config.shop.bankOwner),
  }
}

export async function getPublicSettings() {
  return {
    shippingFee: await getShippingFee(),
    freeShipThreshold: await getFreeShipThreshold(),
    lowStockThreshold: await getLowStockThreshold(),
  }
}

export async function getAdminSettings() {
  return {
    shippingFee: await getShippingFee(),
    freeShipThreshold: await getFreeShipThreshold(),
    lowStockThreshold: await getLowStockThreshold(),
    bank: await getBank(),
  }
}

function checkBank(bank: BankRequest | null): void {
  if (bank === null) {
    return
  }
  optionalText(bank.name, 'Tên ngân hàng', MAX_NAME)
  optionalText(bank.owner, 'Chủ tài khoản', MAX_NAME)
  const account = optionalText(bank.account, 'Số tài khoản', 30)
  if (account !== null && !/^[0-9]+$/.test(account)) {
    throw new AppException('INPUT_INVALID', 'Số tài khoản chỉ gồm chữ số')
  }
}

function checkRequest(request: SettingsRequest): void {
  for (const value of [request.shippingFee, request.freeShipThreshold, request.lowStockThreshold]) {
    if (value !== null && value < 0) {
      throw new AppException('SETTING_INVALID')
    }
  }
  if (request.shippingFee !== null) {
    requireMoney(request.shippingFee, 'Phí ship')
    if (request.shippingFee > MAX_SHIPPING_FEE) {
      throw new AppException('INPUT_INVALID', 'Phí ship tối đa 10 triệu đồng')
    }
  }
  if (request.freeShipThreshold !== null) {
    requireMoney(request.freeShipThreshold, 'Ngưỡng miễn phí ship')
  }
  if (request.lowStockThreshold !== null && request.lowStockThreshold > 1000) {
    throw new AppException('INPUT_INVALID', 'Ngưỡng sắp hết hàng tối đa 1000')
  }
  checkBank(request.bank)
}

async function save(key: string, value: string): Promise<void> {
  await execute('INSERT INTO settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = ?', [key, value, value])
}

async function saveBank(bank: BankRequest | null): Promise<void> {
  if (bank === null) {
    return
  }
  if (bank.name !== null && bank.name !== undefined) {
    await save(BANK_NAME, bank.name.trim())
  }
  if (bank.account !== null && bank.account !== undefined) {
    await save(BANK_ACCOUNT, bank.account.trim())
  }
  if (bank.owner !== null && bank.owner !== undefined) {
    await save(BANK_OWNER, bank.owner.trim())
  }
}

export async function updateSettings(request: SettingsRequest) {
  checkRequest(request)
  await transaction(async () => {
    if (request.shippingFee !== null) {
      await save(SHIPPING_FEE, String(request.shippingFee))
    }
    if (request.freeShipThreshold !== null) {
      await save(FREE_SHIP, String(request.freeShipThreshold))
    }
    if (request.lowStockThreshold !== null) {
      await save(LOW_STOCK, String(request.lowStockThreshold))
    }
    await saveBank(request.bank)
  })
  return await getAdminSettings()
}

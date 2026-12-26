import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { booleanBody, dateTimeBody, intBody, textBody } from '../utils/bodyValues.ts'
import { now } from '../utils/dates.ts'
import { isBlank, MAX_USAGE_LIMIT, requireMoney } from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'
import { checkEnum, numberBody } from '../utils/params.ts'
import { calculateDiscount, checkVoucherError } from '../utils/voucher.ts'

const VOUCHER_TYPES = ['PERCENT', 'FIXED'] as const
const ACTIVE_LIMIT = 6

function toDTO(voucher: Row) {
  return {
    id: voucher.voucher_id,
    code: voucher.code,
    type: voucher.type,
    value: voucher.discount_value,
    minOrderAmount: voucher.min_order_amount,
    maxDiscount: voucher.max_discount,
    startAt: voucher.start_at,
    endAt: voucher.end_at,
    usageLimit: voucher.usage_limit,
    usedCount: voucher.used_count,
    isActive: voucher.is_active,
  }
}

function toActiveDTO(voucher: Row) {
  return {
    code: voucher.code,
    type: voucher.type,
    value: voucher.discount_value,
    minOrderAmount: voucher.min_order_amount,
    maxDiscount: voucher.max_discount,
    endAt: voucher.end_at,
  }
}

function readRequest(body: any) {
  return {
    code: textBody(body.code, 'code'),
    type: body.type === undefined || body.type === null ? null : checkEnum(body.type, 'type', VOUCHER_TYPES),
    discount_value: numberBody(body.value, 'value'),
    min_order_amount: numberBody(body.minOrderAmount, 'minOrderAmount'),
    max_discount: numberBody(body.maxDiscount, 'maxDiscount'),
    start_at: dateTimeBody(body.startAt, 'startAt'),
    end_at: dateTimeBody(body.endAt, 'endAt'),
    usage_limit: intBody(body.usageLimit, 'usageLimit'),
    is_active: booleanBody(body.isActive, 'isActive'),
  }
}

async function findVoucher(id: number): Promise<Row> {
  const voucher = await findOne('SELECT * FROM vouchers WHERE voucher_id = ?', [id])
  if (voucher === null) {
    throw new AppException('VOUCHER_NOT_FOUND')
  }
  return voucher
}

async function findByCode(code: string): Promise<Row | null> {
  return await findOne('SELECT * FROM vouchers WHERE code = ?', [code.trim().toUpperCase()])
}

async function checkCodeFree(code: string): Promise<void> {
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    throw new AppException('VOUCHER_INVALID', 'Mã phải từ 3 đến 30 ký tự gồm chữ, số, gạch ngang hoặc gạch dưới')
  }
  if ((await findByCode(code)) !== null) {
    throw new AppException('VOUCHER_CODE_EXISTS')
  }
}

function applyFields(voucher: Row, request: Row): void {
  const names = ['type', 'discount_value', 'min_order_amount', 'max_discount', 'start_at', 'end_at', 'usage_limit', 'is_active']
  for (const name of names) {
    if (request[name] !== null) {
      voucher[name] = request[name]
    }
  }
}

function checkVoucher(voucher: Row): void {
  if (voucher.type === null || voucher.discount_value === null || voucher.discount_value <= 0) {
    throw new AppException('VOUCHER_INVALID', 'Loại mã và giá trị giảm (lớn hơn 0) là bắt buộc')
  }
  if (voucher.type === 'PERCENT' && voucher.discount_value > 100) {
    throw new AppException('VOUCHER_INVALID', 'Giảm theo phần trăm không được vượt quá 100')
  }
  if (voucher.min_order_amount < 0) {
    throw new AppException('VOUCHER_INVALID', 'Đơn tối thiểu phải >= 0')
  }
  if (voucher.max_discount !== null && voucher.max_discount <= 0) {
    throw new AppException('VOUCHER_INVALID', 'Giảm tối đa phải lớn hơn 0')
  }
  if (voucher.usage_limit !== null && voucher.usage_limit < 1) {
    throw new AppException('VOUCHER_INVALID', 'Giới hạn lượt dùng phải >= 1')
  }
  if (voucher.type === 'FIXED') {
    requireMoney(voucher.discount_value, 'Số tiền giảm')
  }
  requireMoney(voucher.min_order_amount, 'Đơn tối thiểu')
  if (voucher.max_discount !== null) {
    requireMoney(voucher.max_discount, 'Giảm tối đa')
  }
  if (voucher.usage_limit !== null && voucher.usage_limit > MAX_USAGE_LIMIT) {
    throw new AppException('VOUCHER_INVALID', 'Giới hạn lượt dùng tối đa ' + MAX_USAGE_LIMIT)
  }
  if (voucher.start_at !== null && voucher.end_at !== null && new Date(voucher.end_at) <= new Date(voucher.start_at)) {
    throw new AppException('VOUCHER_INVALID', 'Thời gian kết thúc phải sau thời gian bắt đầu')
  }
}

export async function getActiveVouchers() {
  const time = now()
  const vouchers = await findAll(
    'SELECT * FROM vouchers WHERE is_active = true AND (start_at IS NULL OR start_at <= ?) AND (end_at IS NULL OR end_at > ?)' +
      ' AND (usage_limit IS NULL OR used_count < usage_limit)' +
      ' ORDER BY CASE WHEN end_at IS NULL THEN 1 ELSE 0 END, end_at ASC, voucher_id ASC LIMIT ?',
    [time, time, ACTIVE_LIMIT],
  )
  return vouchers.map(toActiveDTO)
}

export async function getVouchers(page: number, size: number) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('VOUCHER_INVALID', 'page phải >= 0 và size từ 1 đến 100')
  }
  const vouchers = await findAll('SELECT * FROM vouchers ORDER BY voucher_id DESC LIMIT ? OFFSET ?', [size, page * size])
  const count = await findOne('SELECT COUNT(*) AS total FROM vouchers')
  return toPage(vouchers.map(toDTO), page, size, count?.total)
}

export async function createVoucher(body: any) {
  const request = readRequest(body)
  if (request.code === null) {
    throw new AppException('VOUCHER_INVALID')
  }
  const code = request.code.trim().toUpperCase()
  await checkCodeFree(code)
  const voucher: Row = {
    code: code,
    type: null,
    discount_value: null,
    min_order_amount: 0,
    max_discount: null,
    start_at: null,
    end_at: null,
    usage_limit: null,
    used_count: 0,
    is_active: true,
  }
  applyFields(voucher, request)
  checkVoucher(voucher)
  const id = await insert('vouchers', voucher)
  return toDTO(await findVoucher(id))
}

export async function updateVoucher(id: number, body: any) {
  const request = readRequest(body)
  const voucher = await findVoucher(id)
  if (request.code !== null) {
    const code = request.code.trim().toUpperCase()
    if (code !== voucher.code) {
      await checkCodeFree(code)
    }
    voucher.code = code
  }
  applyFields(voucher, request)
  checkVoucher(voucher)
  await execute(
    'UPDATE vouchers SET code = ?, type = ?, discount_value = ?, min_order_amount = ?, max_discount = ?, start_at = ?, end_at = ?, usage_limit = ?, is_active = ? WHERE voucher_id = ?',
    [
      voucher.code,
      voucher.type,
      voucher.discount_value,
      voucher.min_order_amount,
      voucher.max_discount,
      voucher.start_at,
      voucher.end_at,
      voucher.usage_limit,
      voucher.is_active,
      id,
    ],
  )
  return toDTO(await findVoucher(id))
}

export async function deleteVoucher(id: number): Promise<void> {
  await findVoucher(id)
  await execute('UPDATE vouchers SET is_active = false WHERE voucher_id = ?', [id])
}

export async function validateVoucher(code: string | null, subtotal: number | null) {
  const result = { valid: false, discountAmount: 0, message: '' }
  if (code === null || isBlank(code)) {
    result.message = 'Vui lòng nhập mã giảm giá'
    return result
  }
  if (subtotal === null || subtotal < 0) {
    result.message = 'Tổng tiền hàng không hợp lệ'
    return result
  }
  const voucher = await findByCode(code)
  const error = checkVoucherError(voucher, subtotal, now())
  if (voucher === null || error !== null) {
    result.message = error ?? ''
    return result
  }
  result.valid = true
  result.discountAmount = calculateDiscount(voucher, subtotal)
  result.message = 'Áp dụng mã giảm giá thành công'
  return result
}

export async function applyVoucher(code: string, subtotal: number): Promise<number> {
  return await transaction(async () => {
    const voucher = await findByCode(code)
    const error = checkVoucherError(voucher, subtotal, now())
    if (voucher === null || error !== null) {
      throw new AppException('VOUCHER_NOT_APPLICABLE', error ?? undefined)
    }
    const result = await execute(
      'UPDATE vouchers SET used_count = used_count + 1 WHERE voucher_id = ? AND (usage_limit IS NULL OR used_count < usage_limit)',
      [voucher.voucher_id],
    )
    if (result.affectedRows === 0) {
      throw new AppException('VOUCHER_NOT_APPLICABLE', 'Mã giảm giá đã hết lượt sử dụng')
    }
    return calculateDiscount(voucher, subtotal)
  })
}

export async function decreaseUsedCount(code: string): Promise<void> {
  await execute('UPDATE vouchers SET used_count = used_count - 1 WHERE code = ? AND used_count > 0', [code])
}

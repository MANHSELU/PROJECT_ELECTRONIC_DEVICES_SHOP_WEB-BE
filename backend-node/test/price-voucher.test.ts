import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addDays, now, toDateTimeText } from '../src/utils/dates.ts'
import { getUnitPrice } from '../src/utils/price.ts'
import { calculateDiscount, checkVoucherError } from '../src/utils/voucher.ts'

const TIERS = [
  { min_qty: 100, unit_price: 700 },
  { min_qty: 10, unit_price: 900 },
]

function makeVoucher(type: string, value: number, extra: Row = {}): Row {
  return {
    code: 'TEST10',
    type: type,
    discount_value: value,
    min_order_amount: 0,
    max_discount: null,
    start_at: null,
    end_at: null,
    usage_limit: null,
    used_count: 0,
    is_active: true,
    ...extra,
  }
}

test('không có bậc giá thì dùng giá gốc', () => {
  assert.equal(getUnitPrice(1000, 50, []), 1000)
})

test('dưới bậc đầu tiên thì dùng giá gốc', () => {
  assert.equal(getUnitPrice(1000, 9, TIERS), 1000)
})

test('đúng số lượng của bậc thì dùng giá bậc', () => {
  assert.equal(getUnitPrice(1000, 10, TIERS), 900)
  assert.equal(getUnitPrice(1000, 100, TIERS), 700)
})

test('giữa hai bậc thì dùng bậc thấp hơn', () => {
  assert.equal(getUnitPrice(1000, 99, TIERS), 900)
  assert.equal(getUnitPrice(1000, 500, TIERS), 700)
})

test('thành tiền dùng giá áp dụng', () => {
  assert.equal(getUnitPrice(1000, 10, TIERS) * 10, 9000)
})

test('phần trăm làm tròn xuống', () => {
  assert.equal(calculateDiscount(makeVoucher('PERCENT', 10), 12345), 1234)
})

test('phần trăm không quá mức tối đa', () => {
  assert.equal(calculateDiscount(makeVoucher('PERCENT', 20, { max_discount: 50000 }), 1000000), 50000)
})

test('mã cố định lấy đúng giá trị', () => {
  assert.equal(calculateDiscount(makeVoucher('FIXED', 30000), 100000), 30000)
})

test('tiền giảm không vượt tiền hàng', () => {
  assert.equal(calculateDiscount(makeVoucher('FIXED', 30000), 20000), 20000)
})

test('chưa đạt đơn tối thiểu thì không giảm và báo lỗi', () => {
  const voucher = makeVoucher('FIXED', 30000, { min_order_amount: 200000 })
  assert.equal(calculateDiscount(voucher, 100000), 0)
  assert.equal(checkVoucherError(voucher, 100000, now()), 'Đơn hàng chưa đạt giá trị tối thiểu 200000đ để dùng mã')
})

test('mã hợp lệ không có lỗi', () => {
  assert.equal(checkVoucherError(makeVoucher('FIXED', 10000), 100000, now()), null)
})

test('mã hết hạn, chưa bắt đầu, hết lượt bị từ chối', () => {
  const expired = makeVoucher('FIXED', 10000, { end_at: toDateTimeText(addDays(new Date(), -1)) })
  assert.notEqual(checkVoucherError(expired, 100000, now()), null)
  const future = makeVoucher('FIXED', 10000, { start_at: toDateTimeText(addDays(new Date(), 1)) })
  assert.notEqual(checkVoucherError(future, 100000, now()), null)
  const usedUp = makeVoucher('FIXED', 10000, { usage_limit: 5, used_count: 5 })
  assert.notEqual(checkVoucherError(usedUp, 100000, now()), null)
})

test('mã đã tắt hoặc không có bị từ chối', () => {
  assert.notEqual(checkVoucherError(makeVoucher('FIXED', 10000, { is_active: false }), 100000, now()), null)
  assert.notEqual(checkVoucherError(null, 100000, now()), null)
})

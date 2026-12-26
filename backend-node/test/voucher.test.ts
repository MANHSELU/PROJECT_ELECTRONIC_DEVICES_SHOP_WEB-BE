import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, db, expectStatus, get, orderJson, patch, post, remove, stockOf, useApi } from './helpers.ts'

const { addDays, toDateTimeText } = await import('../src/utils/dates.ts')

useApi()

let member: Row
let admin: Row
let product: Row

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  admin = await createUser('admin@test.com', 'ADMIN')
  product = await createProduct('ESP32', 'ESP-001', await createCategory('MCU'), 100000, 50)
})

async function saveVoucher(code: string, type: string, value: number, minOrder: number, extra: Row = {}): Promise<number> {
  return await db.insert('vouchers', { code: code, type: type, discount_value: value, min_order_amount: minOrder, used_count: 0, is_active: true, ...extra })
}

async function validate(code: string, subtotal: number): Promise<any> {
  const result = await post('/api/vouchers/validate', member, { code: code, subtotal: subtotal })
  expectStatus(result, 200)
  return result.body
}

async function usedCount(code: string): Promise<number> {
  return (await db.findOne('SELECT used_count FROM vouchers WHERE code = ?', [code]))?.used_count
}

async function countRows(table: string): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM ??', [table]))?.total
}

async function order(quantity: number, voucherCode: string) {
  expectStatus(await post('/api/cart/items', member, { productId: product.product_id, quantity: quantity }), 201)
  return await post('/api/orders', member, orderJson({ voucherCode: voucherCode }))
}

test('admin tạo mã giảm giá', async () => {
  const request = { code: 'sale10', type: 'PERCENT', value: 10, minOrderAmount: 100000, maxDiscount: 50000, usageLimit: 5 }
  const result = await post('/api/admin/vouchers', admin, request)
  expectStatus(result, 201)
  assert.equal(result.body.code, 'SALE10')
  assert.equal(result.body.type, 'PERCENT')
  assert.equal(result.body.usedCount, 0)
  assert.equal(result.body.isActive, true)
  assert.equal(await countRows('vouchers'), 1)
})

test('trùng mã trả 409', async () => {
  await saveVoucher('SALE10', 'FIXED', 10000, 0)
  expectStatus(await post('/api/admin/vouchers', admin, { code: 'SALE10', type: 'FIXED', value: 5000, minOrderAmount: 0 }), 409)
})

test('dữ liệu mã sai trả 400', async () => {
  const url = '/api/admin/vouchers'
  expectStatus(await post(url, admin, { code: 'BIG', type: 'PERCENT', value: 150, minOrderAmount: 0 }), 400)
  expectStatus(await post(url, admin, { code: 'ZERO', type: 'FIXED', value: 0, minOrderAmount: 0 }), 400)
  expectStatus(await post(url, admin, { code: 'AB', type: 'FIXED', value: 1000, minOrderAmount: 0 }), 400)
  const dates = { startAt: '2030-02-01T00:00:00', endAt: '2030-01-01T00:00:00' }
  expectStatus(await post(url, admin, { code: 'DATES', type: 'FIXED', value: 1000, minOrderAmount: 0, ...dates }), 400)
  assert.equal(await countRows('vouchers'), 0)
})

test('admin xem và sửa mã', async () => {
  const id = await saveVoucher('SALE10', 'FIXED', 10000, 0)
  const list = await get('/api/admin/vouchers', admin)
  expectStatus(list, 200)
  assert.equal(list.body.totalElements, 1)
  assert.equal(list.body.items[0].code, 'SALE10')
  const edited = await patch('/api/admin/vouchers/' + id, admin, { value: 20000 })
  expectStatus(edited, 200)
  assert.equal(edited.body.value, 20000)
  expectStatus(await patch('/api/admin/vouchers/99999', admin, { value: 20000 }), 404)
})

test('xóa là tắt mã', async () => {
  const id = await saveVoucher('SALE10', 'FIXED', 10000, 0)
  expectStatus(await remove('/api/admin/vouchers/' + id, admin), 204)
  const voucher = await db.findOne('SELECT is_active FROM vouchers WHERE voucher_id = ?', [id])
  assert.equal(voucher?.is_active, false)
  assert.equal((await validate('SALE10', 200000)).valid, false)
})

test('mã không có trả valid false chứ không phải 400', async () => {
  const body = await validate('NOPE', 200000)
  assert.equal(body.valid, false)
  assert.equal(body.discountAmount, 0)
})

test('mã trống và tổng tiền âm trả valid false', async () => {
  assert.equal((await validate('', 200000)).valid, false)
  assert.equal((await validate('ANY', -5)).valid, false)
})

test('mã phần trăm tính đúng tiền giảm', async () => {
  await saveVoucher('SALE10', 'PERCENT', 10, 0)
  const body = await validate('sale10', 250000)
  assert.equal(body.valid, true)
  assert.equal(body.discountAmount, 25000)
})

test('mã phần trăm không quá mức tối đa', async () => {
  await saveVoucher('SALE50', 'PERCENT', 50, 0, { max_discount: 30000 })
  const body = await validate('SALE50', 200000)
  assert.equal(body.valid, true)
  assert.equal(body.discountAmount, 30000)
})

test('mã cố định không vượt tiền hàng', async () => {
  await saveVoucher('MINUS50K', 'FIXED', 50000, 0)
  assert.equal((await validate('MINUS50K', 200000)).discountAmount, 50000)
  assert.equal((await validate('MINUS50K', 20000)).discountAmount, 20000)
})

test('kiểm tra đơn tối thiểu', async () => {
  await saveVoucher('BIGONLY', 'FIXED', 10000, 300000)
  assert.equal((await validate('BIGONLY', 299999)).valid, false)
  assert.equal((await validate('BIGONLY', 300000)).valid, true)
})

test('mã hết hạn và chưa bắt đầu không dùng được', async () => {
  await saveVoucher('OLD', 'FIXED', 10000, 0, { end_at: toDateTimeText(addDays(new Date(), -1)) })
  await saveVoucher('SOON', 'FIXED', 10000, 0, { start_at: toDateTimeText(addDays(new Date(), 1)) })
  assert.equal((await validate('OLD', 200000)).valid, false)
  assert.equal((await validate('SOON', 200000)).valid, false)
})

test('kiểm tra lượt sử dụng', async () => {
  await saveVoucher('LIMITED', 'FIXED', 10000, 0, { usage_limit: 2, used_count: 2 })
  assert.equal((await validate('LIMITED', 200000)).valid, false)
})

test('kiểm tra mã cần đăng nhập', async () => {
  expectStatus(await post('/api/vouchers/validate', null, { code: 'ANY', subtotal: 1000 }), 401)
})

test('đơn dùng mã được trừ tiền', async () => {
  await saveVoucher('SALE10', 'PERCENT', 10, 0)
  const result = await order(2, 'sale10')
  expectStatus(result, 201)
  assert.equal(result.body.voucherCode, 'SALE10')
  assert.equal(result.body.discountAmount, 20000)
  assert.equal(result.body.shippingFee, 30000)
  assert.equal(result.body.totalPrice, 210000)
  assert.equal(await usedCount('SALE10'), 1)
})

test('mã sai thì từ chối đơn và không đổi gì', async () => {
  expectStatus(await order(2, 'NOPE'), 400, 18004)
  assert.equal(await stockOf(product), 50)
  assert.equal(await countRows('orders'), 0)
})

test('hết lượt thì đơn thứ hai bị từ chối', async () => {
  await saveVoucher('ONCE', 'FIXED', 10000, 0, { usage_limit: 1 })
  expectStatus(await order(1, 'ONCE'), 201)
  expectStatus(await order(1, 'ONCE'), 400)
})

test('hủy đơn trả lại lượt dùng', async () => {
  await saveVoucher('ONCE', 'FIXED', 10000, 0, { usage_limit: 1 })
  const created = await order(1, 'ONCE')
  expectStatus(created, 201)
  assert.equal(await usedCount('ONCE'), 1)
  expectStatus(await patch('/api/orders/' + created.body.orderId + '/cancel', member), 200)
  assert.equal(await usedCount('ONCE'), 0)
  assert.equal((await validate('ONCE', 100000)).valid, true)
})

test('admin hủy đơn trả lại lượt dùng', async () => {
  await saveVoucher('SALE10', 'PERCENT', 10, 0)
  const created = await order(1, 'SALE10')
  expectStatus(created, 201)
  expectStatus(await patch('/api/admin/orders/' + created.body.orderId + '/status', admin, { status: 'CANCELLED' }), 200)
  assert.equal(await usedCount('SALE10'), 0)
})

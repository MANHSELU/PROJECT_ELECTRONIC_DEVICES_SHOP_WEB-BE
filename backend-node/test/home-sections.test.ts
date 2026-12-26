import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, db, expectStatus, get, post, useApi } from './helpers.ts'

const { addDays, addMinutes, toDateTimeText } = await import('../src/utils/dates.ts')

useApi()

let firstProduct: Row
let secondProduct: Row

beforeEach(async () => {
  const category = await createCategory('CPU')
  firstProduct = await createProduct('Ryzen 5', 'CPU-001', category, 4000000, 10)
  secondProduct = await createProduct('Core i5', 'CPU-002', category, 4500000, 10)
})

async function saveReview(user: Row, product: Row, rating: number, comment: string | null, hoursAgo: number): Promise<void> {
  const time = toDateTimeText(addMinutes(new Date(), -hoursAgo * 60))
  await db.insert('reviews', { user_id: user.user_id, product_id: product.product_id, rating: rating, comment: comment, create_at: time, updated_at: time })
}

async function saveVoucher(code: string, extra: Row = {}): Promise<void> {
  await db.insert('vouchers', { code: code, type: 'FIXED', discount_value: 50000, min_order_amount: 500000, used_count: 0, is_active: true, ...extra })
}

function daysLater(days: number): string {
  return toDateTimeText(addDays(new Date(), days))
}

test('đánh giá mới chỉ lấy đánh giá tốt có nội dung', async () => {
  const anna = await createUser('anna@test.com', 'MEMBER')
  const binh = await createUser('binh@test.com', 'MEMBER')
  const chi = await createUser('chi@test.com', 'MEMBER')
  await saveReview(anna, firstProduct, 5, 'Rat tot', 3)
  await saveReview(binh, firstProduct, 3, 'Binh thuong', 1)
  await saveReview(chi, firstProduct, 4, '   ', 1)
  await saveReview(anna, secondProduct, 4, 'Chay mat', 1)
  await saveReview(binh, secondProduct, 5, null, 1)
  const result = await get('/api/reviews/latest', null)
  expectStatus(result, 200)
  assert.equal(result.body.length, 2)
  const first = result.body[0]
  assert.equal(first.comment, 'Chay mat')
  assert.equal(first.rating, 4)
  assert.equal(first.userName, 'User anna@test.com')
  assert.equal(first.productId, secondProduct.product_id)
  assert.equal(first.productName, 'Core i5')
  assert.ok(first.reviewId)
  assert.ok(first.createdAt)
  assert.equal(result.body[1].comment, 'Rat tot')
})

test('đánh giá mới không có email', async () => {
  const anna = await createUser('anna@test.com', 'MEMBER')
  await db.execute("UPDATE users SET user_name = 'Anna' WHERE user_id = ?", [anna.user_id])
  await saveReview(anna, firstProduct, 5, 'Rat tot', 1)
  const result = await get('/api/reviews/latest', null)
  expectStatus(result, 200)
  assert.equal(result.body[0].userName, 'Anna')
  assert.equal('email' in result.body[0], false)
  const text = result.raw.toString('utf8')
  assert.equal(text.includes('anna@test.com'), false)
  assert.equal(text.includes('"email"'), false)
})

test('đánh giá mới theo limit', async () => {
  for (let i = 1; i <= 8; i++) {
    const user = await createUser('user' + i + '@test.com', 'MEMBER')
    await saveReview(user, firstProduct, 5, 'Review ' + i, i)
  }
  const six = await get('/api/reviews/latest', null)
  assert.equal(six.body.length, 6)
  assert.equal(six.body[0].comment, 'Review 1')
  const three = await get('/api/reviews/latest?limit=3', null)
  assert.equal(three.body.length, 3)
  assert.equal(three.body[2].comment, 'Review 3')
  assert.equal((await get('/api/reviews/latest?limit=12', null)).body.length, 8)
})

test('limit ngoài khoảng trả 400', async () => {
  expectStatus(await get('/api/reviews/latest?limit=0', null), 400, 19000)
  expectStatus(await get('/api/reviews/latest?limit=13', null), 400, 19000)
})

test('đánh giá mới là công khai', async () => {
  const result = await get('/api/reviews/latest', null)
  expectStatus(result, 200)
  assert.deepEqual(result.body, [])
})

test('mã đang dùng được không gồm mã hết hiệu lực', async () => {
  await saveVoucher('OPEN')
  await saveVoucher('OFF', { is_active: false })
  await saveVoucher('SOON', { start_at: daysLater(1) })
  await saveVoucher('OLD', { end_at: daysLater(-1) })
  await saveVoucher('GONE', { usage_limit: 3, used_count: 3 })
  await saveVoucher('STARTED', { start_at: daysLater(-1), usage_limit: 3, used_count: 2 })
  const result = await get('/api/vouchers/active', null)
  expectStatus(result, 200)
  assert.deepEqual(
    result.body.map((voucher: Row) => voucher.code),
    ['OPEN', 'STARTED'],
  )
})

test('mã đang dùng được có đúng các trường', async () => {
  await saveVoucher('SALE50K', { end_at: daysLater(2), max_discount: 50000 })
  const voucher = (await get('/api/vouchers/active', null)).body[0]
  assert.equal(voucher.code, 'SALE50K')
  assert.equal(voucher.type, 'FIXED')
  assert.equal(voucher.value, 50000)
  assert.equal(voucher.minOrderAmount, 500000)
  assert.equal(voucher.maxDiscount, 50000)
  assert.ok(voucher.endAt)
  assert.equal('usedCount' in voucher, false)
  assert.equal('id' in voucher, false)
})

test('mã sắp hết hạn đứng trước', async () => {
  await saveVoucher('FOREVER')
  await saveVoucher('LATE', { end_at: daysLater(10) })
  await saveVoucher('EARLY', { end_at: daysLater(1) })
  await saveVoucher('MIDDLE', { end_at: daysLater(5) })
  const result = await get('/api/vouchers/active', null)
  assert.deepEqual(
    result.body.map((voucher: Row) => voucher.code),
    ['EARLY', 'MIDDLE', 'LATE', 'FOREVER'],
  )
})

test('trả tối đa 6 mã', async () => {
  for (let i = 1; i <= 8; i++) {
    await saveVoucher('CODE' + i, { end_at: daysLater(i) })
  }
  const result = await get('/api/vouchers/active', null)
  assert.equal(result.body.length, 6)
  assert.equal(result.body[0].code, 'CODE1')
  assert.equal(result.body[5].code, 'CODE6')
})

test('xem mã là công khai nhưng kiểm tra mã cần đăng nhập', async () => {
  await saveVoucher('OPEN')
  assert.equal((await get('/api/vouchers/active', null)).body.length, 1)
  expectStatus(await post('/api/vouchers/validate', null, { code: 'OPEN', subtotal: 1000000 }), 401)
})

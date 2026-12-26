import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, findById, get, post, stockOf, useApi } from './helpers.ts'

const { config } = await import('../src/config.ts')
const { cancelExpiredOrders } = await import('../src/jobs.ts')
const { addMinutes, toDateTimeText } = await import('../src/utils/dates.ts')
const { buildQuery, hmacSha512 } = await import('../src/utils/vnpay.ts')

useApi()

const SECRET = 'vnpay-secret-for-test'
let member: Row
let product: Row
let order: Row

beforeEach(async () => {
  config.vnpay.tmnCode = 'TESTCODE'
  config.vnpay.hashSecret = SECRET
  member = await createUser('member@test.com', 'MEMBER')
  product = await createProduct('ESP32', 'ESP-001', await createCategory('MCU'), 100000, 10)
  order = await createOrderWithStatus(member, product, 2, 'PENDING')
  await db.execute("UPDATE orders SET payment_method = 'VNPAY' WHERE order_id = ?", [order.order_id])
})

afterEach(() => {
  config.vnpay.tmnCode = ''
  config.vnpay.hashSecret = ''
})

function signedQuery(code: string, amount: string): string {
  const query = buildQuery({ vnp_TxnRef: order.order_code, vnp_Amount: amount, vnp_ResponseCode: code, vnp_TransactionStatus: code, vnp_TransactionNo: '999' })
  return '?' + query + '&vnp_SecureHash=' + hmacSha512(SECRET, query)
}

async function sendIpn(query: string): Promise<string> {
  const result = await get('/api/payments/vnpay/ipn' + query, null)
  expectStatus(result, 200)
  return result.body.RspCode
}

test('chưa cấu hình VNPay thì báo lỗi, cấu hình rồi thì tạo được link', async () => {
  const url = '/api/orders/' + order.order_id + '/vnpay-url'
  const result = await post(url, member)
  expectStatus(result, 200)
  assert.ok(result.body.paymentUrl.includes('vnp_Amount=20000000&'))
  config.vnpay.tmnCode = ''
  expectStatus(await post(url, member), 400, 8001)
})

test('IPN thành công đánh dấu đã thanh toán đúng một lần', async () => {
  assert.equal(await sendIpn('?vnp_TxnRef=' + order.order_code), '97')
  assert.equal(await sendIpn(signedQuery('00', '1')), '04')
  assert.equal(await sendIpn(signedQuery('00', '20000000')), '00')
  assert.equal(await sendIpn(signedQuery('00', '20000000')), '02')
  assert.equal((await findById('orders', 'order_id', order.order_id)).payment_status, 'PAID')
  assert.equal((await findById('payments', 'order_id', order.order_id)).status, 'PAID')
})

test('IPN thất bại hủy đơn và trả lại tồn kho', async () => {
  assert.equal(await sendIpn(signedQuery('24', '20000000')), '00')
  const saved = await findById('orders', 'order_id', order.order_id)
  assert.equal(saved.status, 'CANCELLED')
  assert.equal(saved.payment_status, 'FAILED')
  assert.equal(await stockOf(product), 12)
})

test('trang quay về chỉ chuyển hướng', async () => {
  const result = await get('/api/payments/vnpay/return' + signedQuery('00', '20000000'), null)
  expectStatus(result, 302)
  assert.equal(result.headers.get('location'), config.frontendUrl + '/orders/' + order.order_id + '?payment=success')
  const unsigned = await get('/api/payments/vnpay/return', null)
  assert.equal(unsigned.headers.get('location'), config.frontendUrl + '/orders?payment=failed')
  assert.equal((await findById('orders', 'order_id', order.order_id)).payment_status, 'UNPAID')
})

test('job hủy đơn VNPay quá 15 phút, bỏ qua đơn tại quầy', async () => {
  const staffOrder = await createOrderWithStatus(member, product, 1, 'PENDING')
  await db.execute("UPDATE orders SET payment_method = 'VNPAY', source = 'STAFF' WHERE order_id = ?", [staffOrder.order_id])
  await cancelExpiredOrders()
  assert.equal((await findById('orders', 'order_id', order.order_id)).status, 'PENDING')

  await db.execute('UPDATE orders SET created_at = ?', [toDateTimeText(addMinutes(new Date(), -16))])
  await cancelExpiredOrders()
  assert.equal((await findById('orders', 'order_id', order.order_id)).status, 'CANCELLED')
  assert.equal((await findById('orders', 'order_id', staffOrder.order_id)).status, 'PENDING')
  assert.equal(await stockOf(product), 12)
})

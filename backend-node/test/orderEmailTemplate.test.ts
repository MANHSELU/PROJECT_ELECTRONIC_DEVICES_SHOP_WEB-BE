import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Row } from '../src/db.ts'
import { buildCreatedBody, buildOtpBody, buildStatusBody } from '../src/utils/orderEmailTemplate.ts'

const line = { name: null, product_name: 'Điện trở <10k>', spec: null, quantity: 3, price: 1500 }

function buildOrder(method: string): Row {
  return {
    order_code: 'DH001',
    receiver_name: 'An',
    receiver_phone: null,
    shipping_address: null,
    payment_method: method,
    shipping_fee: 30000,
    total_price: 34500,
    status: 'PENDING',
    pickup_at_store: false,
    tracking_code: null,
    shipping_unit: null,
  }
}

test('email đặt hàng chặn HTML và có tổng tiền', () => {
  const html = buildCreatedBody('Shop', buildOrder('COD'), [line])
  assert.ok(html.includes('DH001'))
  assert.ok(html.includes('&lt;10k&gt;'))
  assert.ok(!html.includes('<10k>'))
  assert.ok(html.includes('34,500'))
})

test('đơn chuyển khoản có nội dung chuyển khoản', () => {
  const html = buildCreatedBody('Shop', buildOrder('BANK_TRANSFER'), [line])
  assert.ok(html.includes('Nội dung chuyển khoản'))
})

test('email giao hàng có mã vận đơn, email hủy có lý do', () => {
  const order = buildOrder('COD')
  order.status = 'SHIPPING'
  order.tracking_code = 'GHN123'
  order.shipping_unit = 'GHN'
  assert.ok(buildStatusBody('Shop', order, null).includes('GHN123'))

  order.status = 'CANCELLED'
  assert.ok(buildStatusBody('Shop', order, 'Hết hàng').includes('Hết hàng'))
})

test('email OTP có mã', () => {
  const html = buildOtpBody('Shop', '123456')
  assert.ok(html.includes('123456'))
  assert.ok(html.includes('2 phút'))
})

test('dòng hàng ngoài kho dùng tên và thông số đã lưu', () => {
  const order = buildOrder('CASH')
  order.pickup_at_store = true
  const custom = { name: 'Tản nước AIO 360', product_name: null, spec: 'ARGB <3 quạt>', quantity: 1, price: 2500000 }
  const html = buildCreatedBody('Shop', order, [line, custom])
  assert.ok(html.includes('Tản nước AIO 360'))
  assert.ok(html.includes('ARGB &lt;3 quạt&gt;'))
  assert.ok(html.includes('Nhận tại cửa hàng'))
  assert.ok(html.includes('Tiền mặt tại cửa hàng'))
})

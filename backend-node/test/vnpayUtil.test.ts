import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildPaymentUrl, buildQuery, verifySignature } from '../src/utils/vnpay.ts'

test('tham số được sắp xếp theo tên', () => {
  assert.equal(buildQuery({ vnp_b: '2', vnp_a: '1' }), 'vnp_a=1&vnp_b=2')
})

test('giá trị được mã hóa URL', () => {
  assert.equal(buildQuery({ vnp_OrderInfo: 'Thanh toan don DH01&x' }), 'vnp_OrderInfo=Thanh+toan+don+DH01%26x')
})

test('chữ ký đúng thì xác thực được, sửa dữ liệu thì sai', () => {
  const secret = 'test-secret'
  const params = { vnp_TxnRef: 'DH20261121-0001', vnp_Amount: '1500000' }
  const url = buildPaymentUrl('http://pay', params, secret)
  const back = { ...params, vnp_SecureHash: url.substring(url.indexOf('vnp_SecureHash=') + 15) }
  assert.equal(verifySignature(back, secret), true)
  assert.equal(verifySignature(back, 'wrong-secret'), false)

  back.vnp_Amount = '1'
  assert.equal(verifySignature(back, secret), false)
})

test('thiếu chữ ký thì không hợp lệ', () => {
  assert.equal(verifySignature({ vnp_Amount: '1' }, 'secret'), false)
})

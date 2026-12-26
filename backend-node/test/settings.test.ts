import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, expectStatus, get, orderJson, patch, post, useApi } from './helpers.ts'

useApi()

const URL = '/api/admin/settings'
let member: Row
let admin: Row
let product: Row

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  admin = await createUser('admin@test.com', 'ADMIN')
  product = await createProduct('ESP32', 'ESP-001', await createCategory('MCU'), 100000, 50)
})

async function addToCart(user: Row, item: Row, quantity: number): Promise<void> {
  expectStatus(await post('/api/cart/items', user, { productId: item.product_id, quantity: quantity }), 201)
}

test('admin xem cài đặt mặc định', async () => {
  const result = await get(URL, admin)
  expectStatus(result, 200)
  assert.equal(result.body.shippingFee, 30000)
  assert.equal(result.body.freeShipThreshold, 500000)
  assert.equal(result.body.lowStockThreshold, 10)
  assert.equal(result.body.bank.name, 'VCB')
})

test('admin sửa từng phần cài đặt', async () => {
  const result = await patch(URL, admin, { shippingFee: 15000, bank: { name: 'ACB', account: '999', owner: 'SHOP' } })
  expectStatus(result, 200)
  assert.equal(result.body.shippingFee, 15000)
  assert.equal(result.body.freeShipThreshold, 500000)
  assert.equal(result.body.bank.name, 'ACB')
  assert.equal(result.body.bank.account, '999')
  assert.equal((await get(URL, admin)).body.shippingFee, 15000)
})

test('cài đặt âm bị từ chối', async () => {
  expectStatus(await patch(URL, admin, { shippingFee: -1 }), 400)
  expectStatus(await patch(URL, admin, { freeShipThreshold: -5 }), 400)
  expectStatus(await patch(URL, admin, { lowStockThreshold: -1 }), 400)
})

test('khách không sửa được cài đặt', async () => {
  expectStatus(await patch(URL, member, { shippingFee: 1 }), 403)
})

test('cài đặt công khai không cần đăng nhập và không lộ ngân hàng', async () => {
  const result = await get('/api/settings/public', null)
  expectStatus(result, 200)
  assert.equal(result.body.shippingFee, 30000)
  assert.equal(result.body.freeShipThreshold, 500000)
  assert.equal(result.body.lowStockThreshold, 10)
  assert.equal(result.body.bank, undefined)
})

test('cài đặt công khai đổi theo admin', async () => {
  await patch(URL, admin, { shippingFee: 20000, freeShipThreshold: 100000 })
  const result = await get('/api/settings/public', null)
  assert.equal(result.body.shippingFee, 20000)
  assert.equal(result.body.freeShipThreshold, 100000)
})

test('phí ship của đơn theo cài đặt', async () => {
  await patch(URL, admin, { shippingFee: 15000 })
  await addToCart(member, product, 1)
  const order = await post('/api/orders', member, orderJson())
  expectStatus(order, 201)
  assert.equal(order.body.shippingFee, 15000)
  assert.equal(order.body.totalPrice, 115000)
})

test('ngưỡng miễn phí ship của đơn theo cài đặt', async () => {
  await patch(URL, admin, { freeShipThreshold: 100000 })
  await addToCart(member, product, 1)
  const order = await post('/api/orders', member, orderJson())
  expectStatus(order, 201)
  assert.equal(order.body.shippingFee, 0)
  assert.equal(order.body.totalPrice, 100000)
})

test('thông tin thanh toán dùng ngân hàng trong cài đặt', async () => {
  await patch(URL, admin, { bank: { name: 'ACB', account: '555', owner: 'SHOP A' } })
  await addToCart(member, product, 1)
  const order = { receiverName: 'An Nam', receiverPhone: '0912345678', shippingAddress: '12 Pho Hue, Hanoi', paymentMethod: 'BANK_TRANSFER' }
  expectStatus(await post('/api/orders', member, order), 201)
  const info = await get('/api/orders/1/payment-info', member)
  expectStatus(info, 200)
  assert.equal(info.body.bankName, 'ACB')
  assert.equal(info.body.accountNumber, '555')
  assert.equal(info.body.accountOwner, 'SHOP A')
})

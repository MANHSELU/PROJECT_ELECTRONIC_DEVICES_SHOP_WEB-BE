import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, expectStatus, post, stockOf, useApi } from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let cpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  cpu = await createProduct('Ryzen 5', 'CPU-001', await createCategory('CPU'), 100000, 10)
})

function receiptLine(quantity: number, price: number) {
  return { productId: cpu.product_id, quantity: quantity, purchasePrice: price }
}

async function rejectReceipt(lines: unknown[]): Promise<void> {
  expectStatus(await post('/api/admin/stock-receipts', sale, { lines: lines }), 400)
}

test('số điện thoại nhà cung cấp phải đúng khi có nhập', async () => {
  expectStatus(await post('/api/admin/suppliers', sale, { name: 'NCC A', phone: 'abc' }), 400)
  const created = await post('/api/admin/suppliers', sale, { name: 'NCC B', phone: '0911 111 111' })
  expectStatus(created, 201)
  assert.equal(created.body.phone, '0911111111')
  expectStatus(await post('/api/admin/suppliers', sale, { name: 'NCC C' }), 201)
})

test('dòng phiếu nhập có giới hạn', async () => {
  await rejectReceipt([receiptLine(10001, 1000)])
  await rejectReceipt([receiptLine(1, 1000000001)])
  await rejectReceipt([receiptLine(1, 10.5)])
  const many = []
  for (let i = 0; i < 101; i++) {
    many.push(receiptLine(1, 1000))
  }
  await rejectReceipt(many)
  expectStatus(await post('/api/admin/stock-receipts', sale, { lines: [receiptLine(10000, 0)] }), 201)
})

test('điều chỉnh kho không vượt giới hạn', async () => {
  const url = '/api/admin/products/' + cpu.product_id + '/stock-adjust'
  expectStatus(await post(url, admin, { quantityChange: 99991, reason: 'Kiem kho' }), 400)
  assert.equal(await stockOf(cpu), 10)
  expectStatus(await post(url, admin, { quantityChange: 1, reason: 'r'.repeat(501) }), 400)
  assert.equal(await stockOf(cpu), 10)
})

test('số tiền của mã giảm giá có giới hạn', async () => {
  const url = '/api/admin/vouchers'
  const fixed = { code: 'BIG1', type: 'FIXED', value: 1000, minOrderAmount: 0 }
  expectStatus(await post(url, admin, { ...fixed, value: 1000000001 }), 400)
  expectStatus(await post(url, admin, { ...fixed, minOrderAmount: 1000000001 }), 400)
  expectStatus(await post(url, admin, { ...fixed, usageLimit: 100001 }), 400)
  expectStatus(await post(url, admin, { code: 'PCT', type: 'PERCENT', value: 101, minOrderAmount: 0 }), 400)
  expectStatus(await post(url, admin, { ...fixed, usageLimit: 100000 }), 201)
})

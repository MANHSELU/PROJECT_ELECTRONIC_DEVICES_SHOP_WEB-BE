import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, findById, patch, post, stockOf, useApi, withQuote } from './helpers.ts'

useApi()

let sale: Row
let tech: Row
let member: Row
let cpu: Row

beforeEach(async () => {
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  cpu = await createProduct('Ryzen 5', 'CPU-001', await createCategory('CPU'), 100000, 10)
})

async function countStatus(calls: Promise<{ status: number }>[], expected: number): Promise<number> {
  let count = 0
  for (const result of await Promise.all(calls)) {
    assert.ok(result.status < 500, 'status ' + result.status)
    if (result.status === expected) {
      count++
    }
  }
  return count
}

async function counterOrder(needsAssembly: boolean) {
  return await withQuote({
    customerName: 'Khach Le', customerPhone: '0987654321', paymentMethod: 'CASH', pickupAtStore: true, needsAssembly: needsAssembly,
    lines: [{ lineType: 'STOCK', productId: cpu.product_id, quantity: 1 }],
  })
}

test('khách và sale hủy cùng lúc chỉ cộng kho một lần', async () => {
  const order = await createOrderWithStatus(member, cpu, 2, 'PENDING')
  const byMember = '/api/orders/' + order.order_id + '/cancel'
  const bySale = '/api/admin/orders/' + order.order_id + '/status'
  const body = { status: 'CANCELLED', note: 'Trung' }
  const done = await countStatus([patch(byMember, member), patch(bySale, sale, body), patch(byMember, member), patch(bySale, sale, body)], 200)
  assert.equal(done, 1)
  assert.equal(await stockOf(cpu), 12)
})

test('bấm thu tiền nhiều lần không thu quá tổng đơn', async () => {
  const order = await createOrderWithStatus(member, cpu, 1, 'DELIVERED')
  const url = '/api/admin/orders/' + order.order_id + '/receipts'
  const body = { type: 'COLLECT', method: 'BANK_TRANSFER', amount: 100000 }
  assert.equal(await countStatus([post(url, sale, body), post(url, sale, body), post(url, sale, body)], 201), 1)
  assert.equal((await findById('orders', 'order_id', order.order_id)).paid_amount, 100000)
})

test('một báo giá chỉ lên được một đơn khi bấm hai lần', async () => {
  const order = await counterOrder(false)
  assert.equal(await countStatus([post('/api/admin/orders', sale, order), post('/api/admin/orders', sale, order)], 201), 1)
  assert.equal(await stockOf(cpu), 9)
})

test('nhập kho hoàn tất hai lần chỉ cộng một lần', async () => {
  const created = await post('/api/admin/stock-receipts', sale, { lines: [{ productId: cpu.product_id, quantity: 5, purchasePrice: 1000 }] })
  const url = '/api/admin/stock-receipts/' + created.body.id + '/complete'
  assert.equal(await countStatus([post(url, sale), post(url, sale)], 200), 1)
  assert.equal(await stockOf(cpu), 15)
})

test('chỉ một thợ nhận được máy và mỗi sale chỉ có một ca mở', async () => {
  const other = await createUser('tech2@test.com', 'TECHNICIAN')
  const order = await post('/api/admin/orders', sale, await counterOrder(true))
  const url = '/api/tech/jobs/' + order.body.orderId + '/claim'
  assert.equal(await countStatus([post(url, tech), post(url, other)], 200), 1)
  const shift = { openingCash: 0 }
  await Promise.all([post('/api/admin/shifts/open', sale, shift), post('/api/admin/shifts/open', sale, shift)])
  assert.equal((await db.findAll("SELECT * FROM cash_shift WHERE status = 'OPEN'")).length, 1)
})

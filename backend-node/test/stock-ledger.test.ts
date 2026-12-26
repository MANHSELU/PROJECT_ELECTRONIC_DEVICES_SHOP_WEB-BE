import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, findById, get, orderJson, patch, post, stockOf, useApi } from './helpers.ts'

const { decrease, increase } = await import('../src/services/stockLedgerService.ts')
const { cancelExpiredOrders } = await import('../src/jobs.ts')
const { addDays, toDateTimeText } = await import('../src/utils/dates.ts')

useApi()

let member: Row
let category: Row
let product: Row

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  category = await createCategory('CPU')
  product = await createProduct('Ryzen 5', 'CPU-001', category, 100000, 10)
})

async function movementsOf(target: Row): Promise<Row[]> {
  return await db.findAll('SELECT * FROM stock_movement WHERE product_id = ? ORDER BY movement_id DESC', [target.product_id])
}

async function createWebOrder(quantity: number): Promise<number> {
  expectStatus(await post('/api/cart/items', member, { productId: product.product_id, quantity: quantity }), 201)
  const result = await post('/api/orders', member, orderJson())
  expectStatus(result, 201)
  return result.body.orderId
}

test('trừ kho không bao giờ bị âm', async () => {
  const last = await createProduct('Last one', 'LAST-1', category, 50000, 1)
  assert.equal(await decrease(last.product_id, 2, 'SALE', 'ORDER', 1, null, 'Test'), false)
  assert.equal(await stockOf(last), 1)
  assert.equal((await movementsOf(last)).length, 0)
})

test('hai lần trừ cùng lúc chỉ một lần thành công', async () => {
  const last = await createProduct('Last one', 'LAST-1', category, 50000, 1)
  const results = await Promise.all([
    decrease(last.product_id, 1, 'SALE', 'ORDER', 1, null, null),
    decrease(last.product_id, 1, 'SALE', 'ORDER', 2, null, null),
  ])
  assert.deepEqual(results.sort(), [false, true])
  assert.equal(await stockOf(last), 0)
  assert.equal((await movementsOf(last)).length, 1)
})

test('cộng kho ghi sổ kèm tồn sau', async () => {
  const one = await createProduct('One', 'ONE-1', category, 50000, 1)
  await increase(one.product_id, 5, 'RECEIPT', 'RECEIPT', 7, null, 'Nhap hang')
  assert.equal(await stockOf(one), 6)
  const movements = await movementsOf(one)
  assert.equal(movements.length, 1)
  assert.equal(movements[0].movement_type, 'RECEIPT')
  assert.equal(movements[0].quantity_change, 5)
  assert.equal(movements[0].quantity_after, 6)
  assert.equal(movements[0].ref_type, 'RECEIPT')
  assert.equal(movements[0].ref_id, 7)
})

test('trừ kho ghi số âm', async () => {
  assert.equal(await decrease(product.product_id, 4, 'DEFECT', 'ORDER', 1, null, 'Hong'), true)
  assert.equal(await stockOf(product), 6)
  const movements = await movementsOf(product)
  assert.equal(movements.length, 1)
  assert.equal(movements[0].quantity_change, -4)
  assert.equal(movements[0].quantity_after, 6)
})

test('đơn web ghi sổ bán hàng', async () => {
  const orderId = await createWebOrder(2)
  const movements = await movementsOf(product)
  assert.equal(movements.length, 1)
  assert.equal(movements[0].movement_type, 'SALE')
  assert.equal(movements[0].quantity_change, -2)
  assert.equal(movements[0].quantity_after, 8)
  assert.equal(movements[0].ref_type, 'ORDER')
  assert.equal(movements[0].ref_id, orderId)
  assert.equal(movements[0].created_by, member.user_id)
})

test('hủy đơn web ghi sổ trả hàng', async () => {
  const orderId = await createWebOrder(3)
  expectStatus(await patch('/api/orders/' + orderId + '/cancel', member), 200)
  assert.equal(await stockOf(product), 10)
  const movements = await movementsOf(product)
  assert.equal(movements.length, 2)
  assert.equal(movements[0].movement_type, 'ORDER_CANCEL_RETURN')
  assert.equal(movements[0].quantity_change, 3)
  assert.equal(movements[0].quantity_after, 10)
  assert.equal(movements[0].ref_id, orderId)
})

test('đơn web lưu nguồn và thông tin khách', async () => {
  const order = await findById('orders', 'order_id', await createWebOrder(1))
  assert.equal(order.source, 'WEB')
  assert.equal(order.customer_name, 'Nguyen Van A')
  assert.equal(order.customer_phone, '0912345678')
})

test('tự hủy đơn quá hạn chỉ áp dụng cho đơn web', async () => {
  const webOrder = await createOrderWithStatus(member, product, 1, 'PENDING')
  const staffOrder = await createOrderWithStatus(member, product, 1, 'PENDING')
  const twoDaysAgo = toDateTimeText(addDays(new Date(), -2))
  await db.execute("UPDATE orders SET payment_method = 'BANK_TRANSFER', created_at = ?", [twoDaysAgo])
  await db.execute("UPDATE orders SET source = 'STAFF' WHERE order_id = ?", [staffOrder.order_id])
  await cancelExpiredOrders()
  assert.equal((await findById('orders', 'order_id', webOrder.order_id)).status, 'CANCELLED')
  assert.equal((await findById('orders', 'order_id', staffOrder.order_id)).status, 'PENDING')
})

test('nhân viên điều chỉnh kho và xem sổ kho', async () => {
  const sale = await createUser('sale@test.com', 'SALE')
  const url = '/api/admin/products/' + product.product_id
  const adjusted = await post(url + '/stock-adjust', sale, { quantityChange: -3, reason: ' Kiem kho ' })
  expectStatus(adjusted, 200)
  assert.equal(adjusted.body.type, 'ADJUSTMENT')
  assert.equal(adjusted.body.quantityAfter, 7)
  assert.equal(adjusted.body.reason, 'Kiem kho')
  assert.equal(adjusted.body.createdBy, sale.user_name)
  expectStatus(await post(url + '/stock-adjust', sale, { quantityChange: -8, reason: 'x' }), 400, 20003)
  expectStatus(await post(url + '/stock-adjust', sale, { quantityChange: 1 }), 400, 20002)
  expectStatus(await post(url + '/stock-adjust', sale, { quantityChange: 0, reason: 'x' }), 400, 20000)
  const list = await get(url + '/stock-movements', sale)
  assert.equal(list.body.totalElements, 1)
  assert.deepEqual(list.body.items[0], adjusted.body)
  expectStatus(await get('/api/admin/products/99999/stock-movements', sale), 404, 5000)
})

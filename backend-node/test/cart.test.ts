import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addPriceTier, createCategory, createProduct, createUser, db, expectStatus, get, patch, post, remove, useApi } from './helpers.ts'

useApi()

let member: Row
let other: Row
let product: Row

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  other = await createUser('other@test.com', 'MEMBER')
  product = await createProduct('ESP32', 'ESP-001', await createCategory('MCU'), 100000, 10)
})

async function add(quantity: number) {
  return await post('/api/cart/items', member, { productId: product.product_id, quantity: quantity })
}

async function cartRows(user: Row): Promise<Row[]> {
  return await db.findAll('SELECT * FROM shopping_cart WHERE user_id = ?', [user.user_id])
}

async function firstItemUrl(): Promise<string> {
  return '/api/cart/items/' + (await cartRows(member))[0].cart_id
}

async function setMinOrder(quantity: number): Promise<void> {
  await db.execute('UPDATE products SET min_order_qty = ? WHERE product_id = ?', [quantity, product.product_id])
}

test('thêm sản phẩm tạo dòng giỏ hàng', async () => {
  expectStatus(await add(3), 201)
  const cart = await get('/api/cart', member)
  expectStatus(cart, 200)
  assert.equal(cart.body.items.length, 1)
  assert.equal(cart.body.items[0].quantity, 3)
  assert.equal(cart.body.items[0].unitPrice, 100000)
  assert.equal(cart.body.items[0].lineTotal, 300000)
  assert.equal(cart.body.totalPrice, 300000)
  assert.equal(cart.body.totalItems, 3)
})

test('thêm cùng sản phẩm thì cộng dồn', async () => {
  expectStatus(await add(2), 201)
  expectStatus(await add(3), 201)
  const cart = await get('/api/cart', member)
  assert.equal(cart.body.items.length, 1)
  assert.equal(cart.body.items[0].quantity, 5)
})

test('không thêm quá tồn kho', async () => {
  expectStatus(await add(11), 400, 3002)
})

test('cộng dồn không vượt tồn kho', async () => {
  expectStatus(await add(8), 201)
  expectStatus(await add(3), 400)
})

test('số lượng dưới 1 bị từ chối', async () => {
  expectStatus(await add(0), 400)
  expectStatus(await add(-2), 400)
})

test('thêm sản phẩm không có bị từ chối', async () => {
  expectStatus(await post('/api/cart/items', member, { productId: 99999, quantity: 1 }), 400)
})

test('sửa số lượng', async () => {
  await add(2)
  expectStatus(await patch(await firstItemUrl(), member, { quantity: 6 }), 200)
  assert.equal((await get('/api/cart', member)).body.items[0].quantity, 6)
})

test('sửa không vượt tồn kho', async () => {
  await add(2)
  expectStatus(await patch(await firstItemUrl(), member, { quantity: 11 }), 400)
})

test('xóa một dòng', async () => {
  await add(2)
  expectStatus(await remove(await firstItemUrl(), member), 200)
  assert.equal((await get('/api/cart', member)).body.items.length, 0)
})

test('xóa cả giỏ', async () => {
  await add(2)
  expectStatus(await remove('/api/cart', member), 200)
  assert.equal((await cartRows(member)).length, 0)
})

test('dòng giỏ hàng của người khác trả 404', async () => {
  await add(2)
  const url = await firstItemUrl()
  expectStatus(await patch(url, other, { quantity: 3 }), 404)
  expectStatus(await remove(url, other), 404)
  assert.equal((await cartRows(member)).length, 1)
})

test('giỏ hàng của mỗi người riêng nhau', async () => {
  await add(2)
  assert.equal((await get('/api/cart', other)).body.items.length, 0)
})

test('thêm dưới số lượng tối thiểu thì tự nâng lên', async () => {
  await setMinOrder(5)
  expectStatus(await add(2), 201)
  const item = (await get('/api/cart', member)).body.items[0]
  assert.equal(item.quantity, 5)
  assert.equal(item.minOrderQty, 5)
})

test('sửa dưới số lượng tối thiểu bị từ chối', async () => {
  await setMinOrder(5)
  await add(6)
  expectStatus(await patch(await firstItemUrl(), member, { quantity: 3 }), 400, 17000)
})

test('bậc giá làm giảm đơn giá', async () => {
  await addPriceTier(product, 5, 90000)
  await addPriceTier(product, 8, 80000)
  await add(2)
  assert.equal((await get('/api/cart', member)).body.items[0].unitPrice, 100000)
  const url = await firstItemUrl()
  await patch(url, member, { quantity: 5 })
  const five = await get('/api/cart', member)
  assert.equal(five.body.items[0].unitPrice, 90000)
  assert.equal(five.body.items[0].lineTotal, 450000)
  await patch(url, member, { quantity: 9 })
  const nine = await get('/api/cart', member)
  assert.equal(nine.body.items[0].unitPrice, 80000)
  assert.equal(nine.body.totalPrice, 720000)
})

test('đường dẫn addToCart cũ vẫn chạy', async () => {
  expectStatus(await post('/api/addToCart', member, { product_id: product.product_id }), 201)
  expectStatus(await post('/api/addToCart', member, { product_id: 99999 }), 400, 1005)
})

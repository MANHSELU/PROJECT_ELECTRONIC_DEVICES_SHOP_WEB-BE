import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import {
  addPriceTier,
  createCategory,
  createOrderWithStatus,
  createProduct,
  createUser,
  db,
  expectStatus,
  get,
  orderJson,
  outbox,
  patch,
  post,
  stockOf,
  useApi,
} from './helpers.ts'

useApi()

let member: Row
let other: Row
let admin: Row
let sale: Row
let category: Row
let product: Row

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  other = await createUser('other@test.com', 'MEMBER')
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  category = await createCategory('MCU')
  product = await createProduct('ESP32', 'ESP-001', category, 100000, 10)
})

async function addToCart(user: Row, item: Row, quantity: number): Promise<void> {
  expectStatus(await post('/api/cart/items', user, { productId: item.product_id, quantity: quantity }), 201)
}

async function createOrderViaApi(user: Row, quantity: number, extra: Record<string, unknown> = {}): Promise<number> {
  await addToCart(user, product, quantity)
  const result = await post('/api/orders', user, orderJson(extra))
  expectStatus(result, 201)
  return result.body.orderId
}

async function changeStatus(orderId: number, user: Row, body: Record<string, unknown>) {
  return await patch('/api/admin/orders/' + orderId + '/status', user, body)
}

async function cancel(orderId: number, user: Row) {
  return await patch('/api/orders/' + orderId + '/cancel', user)
}

async function setStock(item: Row, quantity: number): Promise<void> {
  await db.execute('UPDATE products SET quantity = ? WHERE product_id = ?', [quantity, item.product_id])
}

async function countRows(table: string): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM ??', [table]))!.total
}

test('tạo đơn tính đúng tiền và xóa giỏ hàng', async () => {
  await addToCart(member, product, 2)
  const result = await post('/api/orders', member, orderJson())
  expectStatus(result, 201)
  assert.equal(result.body.status, 'PENDING')
  assert.equal(result.body.paymentStatus, 'UNPAID')
  assert.equal(result.body.shippingFee, 30000)
  assert.equal(result.body.discountAmount, 0)
  assert.equal(result.body.totalPrice, 230000)
  assert.equal(result.body.items.length, 1)
  assert.equal(result.body.items[0].quantity, 2)
  assert.equal(result.body.history.length, 1)
  assert.equal(await stockOf(product), 8)
  assert.equal(await countRows('shopping_cart'), 0)
  assert.equal(outbox.length, 1)
  assert.ok(outbox[0].subject.includes('[TestShop] Xác nhận đơn hàng DH'))
})

test('miễn phí ship khi tiền hàng đạt ngưỡng', async () => {
  await addToCart(member, product, 5)
  const result = await post('/api/orders', member, orderJson())
  expectStatus(result, 201)
  assert.equal(result.body.shippingFee, 0)
  assert.equal(result.body.totalPrice, 500000)
})

test('đơn hàng dùng bậc giá', async () => {
  await addPriceTier(product, 4, 90000)
  await addToCart(member, product, 4)
  const result = await post('/api/orders', member, orderJson())
  expectStatus(result, 201)
  assert.equal(result.body.items[0].price, 90000)
  assert.equal(result.body.totalPrice, 390000)
})

test('giỏ hàng trống thì không tạo được đơn', async () => {
  expectStatus(await post('/api/orders', member, orderJson()), 400, 4000)
})

test('thiếu hàng thì từ chối đơn và không đổi gì', async () => {
  await addToCart(member, product, 5)
  await setStock(product, 3)
  expectStatus(await post('/api/orders', member, orderJson()), 400, 4001)
  assert.equal(await stockOf(product), 3)
  assert.equal(await countRows('shopping_cart'), 1)
  assert.equal(await countRows('orders'), 0)
})

test('dòng thứ hai lỗi thì dòng đầu được hoàn lại', async () => {
  const second = await createProduct('Uno', 'ARD-001', category, 50000, 5)
  await addToCart(member, product, 2)
  await addToCart(member, second, 4)
  await setStock(second, 1)
  expectStatus(await post('/api/orders', member, orderJson()), 400)
  assert.equal(await stockOf(product), 10)
  assert.equal(await stockOf(second), 1)
  assert.equal(await countRows('shopping_cart'), 2)
})

test('số điện thoại sai thì bị từ chối', async () => {
  await addToCart(member, product, 1)
  expectStatus(await post('/api/orders', member, orderJson({ receiverPhone: '12345' })), 400, 4002)
  assert.equal(await stockOf(product), 10)
})

test('thiếu thông tin người nhận thì bị từ chối', async () => {
  await addToCart(member, product, 1)
  expectStatus(await post('/api/orders', member, orderJson({ receiverName: undefined })), 400, 4006)
  expectStatus(await post('/api/orders', member, orderJson({ paymentMethod: undefined })), 400)
})

test('tài khoản bị cấm không đặt được hàng', async () => {
  await addToCart(member, product, 1)
  await db.execute("UPDATE users SET status = 'BANNED' WHERE user_id = ?", [member.user_id])
  expectStatus(await post('/api/orders', member, orderJson()), 400)
})

test('hủy đơn thì trả lại tồn kho', async () => {
  const orderId = await createOrderViaApi(member, 3)
  assert.equal(await stockOf(product), 7)
  const result = await cancel(orderId, member)
  expectStatus(result, 200)
  assert.equal(result.body.status, 'CANCELLED')
  assert.equal(await stockOf(product), 10)
})

test('không hủy đơn hai lần', async () => {
  const orderId = await createOrderViaApi(member, 3)
  expectStatus(await cancel(orderId, member), 200)
  expectStatus(await cancel(orderId, member), 400, 4004)
  assert.equal(await stockOf(product), 10)
})

test('đơn đã sẵn sàng thì khách không hủy được', async () => {
  const orderId = await createOrderViaApi(member, 1)
  expectStatus(await changeStatus(orderId, sale, { status: 'READY' }), 200)
  expectStatus(await cancel(orderId, member), 400)
})

test('nhân viên chuyển đơn qua đủ các bước', async () => {
  const orderId = await createOrderViaApi(member, 1)
  const ready = await changeStatus(orderId, sale, { status: 'READY' })
  expectStatus(ready, 200)
  assert.equal(ready.body.status, 'READY')
  const shipping = await changeStatus(orderId, sale, { status: 'SHIPPING', trackingCode: 'VN123', shippingUnit: 'GHN' })
  expectStatus(shipping, 200)
  assert.equal(shipping.body.status, 'SHIPPING')
  assert.equal(shipping.body.trackingCode, 'VN123')
  assert.equal(shipping.body.shippingUnit, 'GHN')
  const delivered = await changeStatus(orderId, sale, { status: 'DELIVERED' })
  expectStatus(delivered, 200)
  assert.equal(delivered.body.status, 'DELIVERED')
  assert.equal(delivered.body.history.length, 4)
})

test('nhảy bước trạng thái trả về 400', async () => {
  const orderId = await createOrderViaApi(member, 1)
  expectStatus(await changeStatus(orderId, sale, { status: 'DELIVERED' }), 400, 4005)
  expectStatus(await changeStatus(orderId, sale, { status: 'SHIPPING' }), 400)
  expectStatus(await changeStatus(orderId, sale, { status: 'SAI' }), 400)
})

test('đơn đã giao không đổi được trạng thái', async () => {
  const order = await createOrderWithStatus(member, product, 1, 'DELIVERED')
  expectStatus(await changeStatus(order.order_id, admin, { status: 'CANCELLED' }), 400)
})

test('quản trị viên hủy đơn thì trả lại tồn kho', async () => {
  const orderId = await createOrderViaApi(member, 4)
  assert.equal(await stockOf(product), 6)
  const result = await changeStatus(orderId, admin, { status: 'CANCELLED', note: 'Het hang' })
  expectStatus(result, 200)
  assert.equal(result.body.status, 'CANCELLED')
  assert.equal(await stockOf(product), 10)
})

test('nhân viên đánh dấu đơn đã thanh toán', async () => {
  const orderId = await createOrderViaApi(member, 1)
  const result = await patch('/api/admin/orders/' + orderId + '/payment', sale, { paymentStatus: 'PAID' })
  expectStatus(result, 200)
  assert.equal(result.body.paymentStatus, 'PAID')
})

test('đơn đã hủy không đánh dấu thanh toán được', async () => {
  const orderId = await createOrderViaApi(member, 1)
  expectStatus(await cancel(orderId, member), 200)
  expectStatus(await patch('/api/admin/orders/' + orderId + '/payment', sale, { paymentStatus: 'PAID' }), 400)
})

test('khách chỉ thấy đơn của mình', async () => {
  await createOrderViaApi(member, 1)
  await createOrderViaApi(other, 1)
  const result = await get('/api/orders', member)
  expectStatus(result, 200)
  assert.equal(result.body.totalElements, 1)
})

test('đơn của người khác trả về 404', async () => {
  const orderId = await createOrderViaApi(member, 1)
  expectStatus(await get('/api/orders/' + orderId, other), 404)
  expectStatus(await cancel(orderId, other), 404)
  expectStatus(await get('/api/orders/' + orderId + '/payment-info', other), 404)
  expectStatus(await get('/api/orders/' + orderId, member), 200)
})

test('quản trị viên thấy mọi đơn và lọc được', async () => {
  const first = await createOrderViaApi(member, 1)
  await createOrderViaApi(other, 1)
  await changeStatus(first, sale, { status: 'READY' })
  assert.equal((await get('/api/admin/orders', admin)).body.totalElements, 2)
  assert.equal((await get('/api/admin/orders?status=READY', admin)).body.totalElements, 1)
  expectStatus(await get('/api/admin/orders/' + first, admin), 200)
  expectStatus(await get('/api/admin/orders/99999', admin), 404)

  const day = (await get('/api/admin/orders/' + first, admin)).body.createdAt.substring(0, 10)
  assert.equal((await get('/api/admin/orders?fromDate=' + day + '&toDate=' + day, admin)).body.totalElements, 2)
  assert.equal((await get('/api/admin/orders?toDate=2020-01-01', admin)).body.totalElements, 0)
  assert.equal((await get('/api/admin/orders?keyword=dh', admin)).body.totalElements, 2)
  assert.equal((await get('/api/admin/orders?needRefund=true', admin)).body.totalElements, 0)
})

test('thông tin chuyển khoản chỉ có ở đơn chuyển khoản', async () => {
  const codOrder = await createOrderViaApi(member, 1)
  expectStatus(await get('/api/orders/' + codOrder + '/payment-info', member), 400)

  const bankOrder = await createOrderViaApi(member, 1, { paymentMethod: 'BANK_TRANSFER' })
  const result = await get('/api/orders/' + bankOrder + '/payment-info', member)
  expectStatus(result, 200)
  assert.equal(result.body.bankName, 'VCB')
  assert.equal(result.body.accountNumber, '0123456789')
  assert.equal(result.body.amount, 130000)
})

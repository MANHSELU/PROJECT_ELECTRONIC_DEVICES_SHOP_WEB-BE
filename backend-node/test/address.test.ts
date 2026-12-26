import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { now } from '../src/utils/dates.ts'
import {
  createCategory,
  createProduct,
  createUser,
  db,
  expectStatus,
  findById,
  get,
  orderJson,
  patch,
  post,
  remove,
  stockOf,
  useApi,
} from './helpers.ts'

useApi()

let member: Row
let other: Row
let product: Row

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  other = await createUser('other@test.com', 'MEMBER')
  product = await createProduct('ESP32', 'ESP-001', await createCategory('MCU'), 100000, 50)
})

function addressJson(name: string, phone: string, line: string) {
  return { receiverName: name, phone: phone, addressLine: line }
}

async function saveAddress(user: Row, name: string, phone: string, line: string, isDefault = false): Promise<number> {
  return await db.insert('address', {
    user_id: user.user_id,
    receiver_name: name,
    phone: phone,
    address_line: line,
    is_default: isDefault,
    created_at: now(),
  })
}

async function addToCart(user: Row, item: Row, quantity: number): Promise<void> {
  expectStatus(await post('/api/cart/items', user, { productId: item.product_id, quantity: quantity }), 201)
}

test('địa chỉ đầu tiên là mặc định', async () => {
  const first = await post('/api/addresses', member, addressJson('An', '0911111111', '1 Le Loi, Quan 1'))
  expectStatus(first, 201)
  assert.equal(first.body.receiverName, 'An')
  assert.equal(first.body.isDefault, true)
  const second = await post('/api/addresses', member, addressJson('Binh', '0922222222', '2 Hai Ba Trung'))
  expectStatus(second, 201)
  assert.equal(second.body.isDefault, false)
  assert.equal((await get('/api/addresses', member)).body.length, 2)
})

test('địa chỉ sai dữ liệu bị từ chối', async () => {
  expectStatus(await post('/api/addresses', member, addressJson('An', '123', '1 Le Loi, Quan 1')), 400)
  expectStatus(await post('/api/addresses', member, addressJson(' ', '0911111111', '1 Le Loi, Quan 1')), 400)
  expectStatus(await post('/api/addresses', member, addressJson('An', '0911111111', '')), 400)
})

test('tối đa 10 địa chỉ', async () => {
  for (let i = 0; i < 10; i++) {
    expectStatus(await post('/api/addresses', member, addressJson('An', '0911111111', 'Dia chi so ' + i)), 201)
  }
  expectStatus(await post('/api/addresses', member, addressJson('An', '0911111111', 'Dia chi so 11')), 400)
})

test('chỉ sửa trường được gửi lên', async () => {
  const id = await saveAddress(member, 'An', '0911111111', '1 Le Loi, Quan 1')
  const result = await patch('/api/addresses/' + id, member, { addressLine: '99 Tran Hung Dao' })
  expectStatus(result, 200)
  assert.equal(result.body.addressLine, '99 Tran Hung Dao')
  assert.equal(result.body.receiverName, 'An')
})

test('chỉ có một địa chỉ mặc định', async () => {
  const first = await saveAddress(member, 'An', '0911111111', '1 Le Loi, Quan 1', true)
  const second = await saveAddress(member, 'Binh', '0922222222', '2 Hai Ba Trung')
  const result = await patch('/api/addresses/' + second + '/default', member)
  expectStatus(result, 200)
  assert.equal(result.body.isDefault, true)
  assert.equal((await findById('address', 'address_id', first)).is_default, false)
})

test('xóa địa chỉ mặc định thì địa chỉ khác lên thay', async () => {
  const first = await saveAddress(member, 'An', '0911111111', '1 Le Loi, Quan 1', true)
  const second = await saveAddress(member, 'Binh', '0922222222', '2 Hai Ba Trung')
  expectStatus(await remove('/api/addresses/' + first, member), 204)
  assert.equal((await findById('address', 'address_id', second)).is_default, true)
})

test('địa chỉ của người khác trả 404', async () => {
  const id = await saveAddress(member, 'An', '0911111111', '1 Le Loi, Quan 1')
  expectStatus(await patch('/api/addresses/' + id, other, { receiverName: 'X' }), 404)
  expectStatus(await remove('/api/addresses/' + id, other), 404)
  expectStatus(await patch('/api/addresses/' + id + '/default', other), 404)
  assert.equal((await get('/api/addresses', other)).body.length, 0)
})

test('địa chỉ cần đăng nhập', async () => {
  expectStatus(await get('/api/addresses', null), 401)
})

test('đơn hàng lấy người nhận từ địa chỉ', async () => {
  const id = await saveAddress(member, 'Nguyen Thi B', '0933333333', '5 Nguyen Hue')
  await addToCart(member, product, 1)
  const order = await post('/api/orders', member, { addressId: id, paymentMethod: 'COD' })
  expectStatus(order, 201)
  assert.equal(order.body.receiverName, 'Nguyen Thi B')
  assert.equal(order.body.receiverPhone, '0933333333')
  assert.equal(order.body.shippingAddress, '5 Nguyen Hue')
})

test('addressId ghi đè thông tin người nhận gửi lên', async () => {
  const id = await saveAddress(member, 'Nguyen Thi B', '0933333333', '5 Nguyen Hue')
  await addToCart(member, product, 1)
  const order = await post('/api/orders', member, orderJson({ addressId: id }))
  expectStatus(order, 201)
  assert.equal(order.body.receiverName, 'Nguyen Thi B')
  assert.equal(order.body.shippingAddress, '5 Nguyen Hue')
})

test('đặt hàng bằng địa chỉ của người khác trả 404', async () => {
  const id = await saveAddress(other, 'Nguoi Khac', '0944444444', '9 Pasteur')
  await addToCart(member, product, 1)
  expectStatus(await post('/api/orders', member, { addressId: id, paymentMethod: 'COD' }), 404)
  assert.equal(await stockOf(product), 50)
  assert.equal((await db.findAll('SELECT * FROM orders')).length, 0)
})

test('đặt hàng bằng địa chỉ không tồn tại trả 404', async () => {
  await addToCart(member, product, 1)
  expectStatus(await post('/api/orders', member, { addressId: 99999, paymentMethod: 'COD' }), 404)
})

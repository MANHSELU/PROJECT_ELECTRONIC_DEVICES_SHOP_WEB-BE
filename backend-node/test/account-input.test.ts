import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createUser, expectStatus, patch, post, useApi } from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let member: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  member = await createUser('member@test.com', 'MEMBER')
})

test('tiền của ca có giới hạn', async () => {
  const closeUrl = '/api/admin/shifts/current/close'
  expectStatus(await post('/api/admin/shifts/open', sale, { openingCash: 1000000001 }), 400)
  expectStatus(await post('/api/admin/shifts/open', sale, { openingCash: 10.5 }), 400)
  expectStatus(await post('/api/admin/shifts/open', sale, { openingCash: 0 }), 201)
  expectStatus(await post(closeUrl, sale, { countedCash: 10000000001, note: 'x' }), 400)
  expectStatus(await post(closeUrl, sale, { countedCash: 0, note: 'n'.repeat(1001) }), 400)
  expectStatus(await post(closeUrl, sale, { countedCash: 2000000000, note: 'Ca lon' }), 200)
})

test('cài đặt có giới hạn', async () => {
  expectStatus(await patch('/api/admin/settings', admin, { shippingFee: 10000001 }), 400)
  expectStatus(await patch('/api/admin/settings', admin, { freeShipThreshold: 1000000001 }), 400)
  expectStatus(await patch('/api/admin/settings', admin, { lowStockThreshold: 1001 }), 400)
  expectStatus(await patch('/api/admin/settings', admin, { bank: { account: '12ab' } }), 400)
  expectStatus(await patch('/api/admin/settings', admin, { bank: { account: '' } }), 200)
})

test('hồ sơ cần tên và số điện thoại đúng', async () => {
  expectStatus(await patch('/api/updateProfile', member, { userName: 'A', phone: '0911111111' }), 400)
  expectStatus(await patch('/api/updateProfile', member, { userName: 'An', phone: '123' }), 400)
  expectStatus(await patch('/api/updateProfile', member, { userName: 'An', phone: '' }), 200)
})

test('tài khoản cần tên và email hợp lý', async () => {
  const staff = { name: 'An', email: 'new@test.com', role: 'SALE', password: 'Test@1234' }
  expectStatus(await post('/api/admin/staff', admin, { ...staff, name: 'A' }), 400)
  expectStatus(await post('/api/admin/staff', admin, { ...staff, email: 'a'.repeat(95) + '@test.com' }), 400)
  const account = { username: 'A', email: 'b@test.com', password: 'Test@1234', confirmPassword: 'Test@1234' }
  expectStatus(await post('/api/register', null, account), 400)
})

test('địa chỉ phải đủ dài', async () => {
  expectStatus(await post('/api/addresses', member, { receiverName: 'An', phone: '0911111111', addressLine: 'abc' }), 400)
  const order = { receiverName: 'An', receiverPhone: '0911111111', shippingAddress: 'abc', paymentMethod: 'COD' }
  expectStatus(await post('/api/orders', member, order), 400, 31000)
})

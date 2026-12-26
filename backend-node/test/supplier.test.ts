import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createUser, expectStatus, get, patch, post, useApi } from './helpers.ts'

useApi()

let sale: Row
let member: Row

beforeEach(async () => {
  sale = await createUser('sale@test.com', 'SALE')
  member = await createUser('member@test.com', 'MEMBER')
})

test('số điện thoại nhà cung cấp phải đúng khi có nhập', async () => {
  expectStatus(await post('/api/admin/suppliers', sale, { name: 'NCC A', phone: 'abc' }), 400, 4002)
  const created = await post('/api/admin/suppliers', sale, { name: 'NCC B', phone: '0911 111 111' })
  expectStatus(created, 201)
  assert.equal(created.body.phone, '0911111111')
  assert.equal(created.body.isActive, true)
  expectStatus(await post('/api/admin/suppliers', sale, { name: 'NCC C' }), 201)
})

test('sửa từng phần và lọc nhà cung cấp đang giao dịch', async () => {
  const created = await post('/api/admin/suppliers', sale, { name: 'NCC A', phone: '0911111111' })
  const edited = await patch('/api/admin/suppliers/' + created.body.id, sale, { isActive: false })
  assert.equal(edited.body.phone, '0911111111')
  assert.equal((await get('/api/admin/suppliers', sale)).body.length, 1)
  assert.equal((await get('/api/admin/suppliers?activeOnly=true', sale)).body.length, 0)
})

test('kiểm tra quyền và dữ liệu sai', async () => {
  expectStatus(await get('/api/admin/suppliers', null), 401)
  expectStatus(await get('/api/admin/suppliers', member), 403)
  expectStatus(await get('/api/admin/suppliers/999', sale), 404)
  expectStatus(await get('/api/admin/suppliers/abc', sale), 400)
  expectStatus(await post('/api/admin/suppliers', sale, '{sai'), 400)
  expectStatus(await post('/api/admin/suppliers', sale), 400)
})

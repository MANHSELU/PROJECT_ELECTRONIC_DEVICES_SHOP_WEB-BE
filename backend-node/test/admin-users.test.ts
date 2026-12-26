import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createUser, expectStatus, findById, get, PASSWORD, patch, post, useApi } from './helpers.ts'

useApi()

let admin: Row
let member: Row
let memberUrl: string

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  member = await createUser('member@test.com', 'MEMBER')
  memberUrl = '/api/admin/users/' + member.user_id
})

test('admin khóa và mở khóa khách', async () => {
  expectStatus(await patch(memberUrl + '/ban', admin), 200)
  assert.equal((await findById('users', 'user_id', member.user_id)).status, 'BANNED')
  expectStatus(await patch(memberUrl + '/unban', admin), 200)
  assert.equal((await findById('users', 'user_id', member.user_id)).status, 'ACTIVE')
})

test('admin không khóa được admin khác hoặc chính mình', async () => {
  const otherAdmin = await createUser('admin2@test.com', 'ADMIN')
  expectStatus(await patch('/api/admin/users/' + otherAdmin.user_id + '/ban', admin), 400, 11001)
  expectStatus(await patch('/api/admin/users/' + admin.user_id + '/ban', admin), 400, 11002)
})

test('khóa người không tồn tại trả 400', async () => {
  expectStatus(await patch('/api/admin/users/99999/ban', admin), 400)
})

test('khách bị khóa không đăng nhập được', async () => {
  await patch(memberUrl + '/ban', admin)
  expectStatus(await post('/api/login', null, { email: 'member@test.com', password: PASSWORD }), 400)
})

test('danh sách người dùng lọc theo trạng thái và từ khóa', async () => {
  await patch(memberUrl + '/ban', admin)
  assert.equal((await get('/api/admin/users', admin)).body.totalElements, 2)
  assert.equal((await get('/api/admin/users?status=BANNED', admin)).body.totalElements, 1)
  assert.equal((await get('/api/admin/users?keyword=admin', admin)).body.totalElements, 1)
  expectStatus(await get('/api/admin/users?status=WRONG', admin), 400)
})

test('tạo nhân viên và đổi vai trò', async () => {
  const staff = { name: 'Tho May', email: 'tho@test.com', password: PASSWORD, role: 'technician' }
  const created = await post('/api/admin/staff', admin, staff)
  expectStatus(created, 201)
  assert.equal(created.body.role, 'TECHNICIAN')
  assert.equal(created.body.is_account_enabled, true)
  assert.equal(created.body.phone, null)
  assert.equal(created.body.orderCount, 0)
  expectStatus(await post('/api/admin/staff', admin, staff), 409, 20006)
  expectStatus(await post('/api/admin/staff', admin, { ...staff, role: 'MEMBER' }), 400, 20005)
  expectStatus(await patch(memberUrl + '/role', admin, { role: 'ADMIN' }), 400, 20009)
  expectStatus(await patch('/api/admin/users/' + admin.user_id + '/role', admin, { role: 'SALE' }), 400, 20007)
  const changed = await patch(memberUrl + '/role', admin, { role: 'SALE' })
  expectStatus(changed, 200)
  assert.equal(changed.body.role, 'SALE')
})

import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createUser, db, expectStatus, get, patch, post, useApi } from './helpers.ts'

useApi()

let member: Row
let other: Row
let admin: Row
let conversationUrl: string

beforeEach(async () => {
  member = await createUser('member@test.com', 'MEMBER')
  other = await createUser('other@test.com', 'MEMBER')
  admin = await createUser('admin@test.com', 'ADMIN')
  conversationUrl = '/api/admin/conversations/' + member.user_id + '/messages'
})

test('khách nhắn được cho shop', async () => {
  const sent = await post('/api/messages', member, { content: 'Xin chao shop' })
  expectStatus(sent, 201)
  assert.equal(sent.body.content, 'Xin chao shop')
  assert.equal(sent.body.fromMe, true)
  assert.equal((await get('/api/messages', member)).body.length, 1)
})

test('tin trống hoặc quá dài bị từ chối', async () => {
  expectStatus(await post('/api/messages', member, { content: '   ' }), 400)
  expectStatus(await post('/api/messages', member, { content: 'a'.repeat(1001) }), 400)
})

test('shop không có admin thì không nhắn được', async () => {
  await db.execute('DELETE FROM users WHERE user_id = ?', [admin.user_id])
  expectStatus(await post('/api/messages', member, { content: 'Hello' }), 400, 12001)
})

test('admin thấy cuộc trò chuyện và số tin chưa đọc', async () => {
  await post('/api/messages', member, { content: 'Can ho tro' })
  assert.equal((await get('/api/admin/messages/unread-count', admin)).body.count, 1)
  const conversations = await get('/api/admin/conversations', admin)
  expectStatus(conversations, 200)
  assert.equal(conversations.body.length, 1)
  assert.equal(conversations.body[0].userId, member.user_id)
  assert.equal(conversations.body[0].unreadCount, 1)
})

test('admin mở cuộc trò chuyện thì tin thành đã đọc', async () => {
  await post('/api/messages', member, { content: 'Can ho tro' })
  const messages = await get(conversationUrl, admin)
  expectStatus(messages, 200)
  assert.equal(messages.body.length, 1)
  assert.equal(messages.body[0].fromMe, false)
  assert.equal((await get('/api/admin/messages/unread-count', admin)).body.count, 0)
})

test('khách nhận được trả lời và số tin chưa đọc', async () => {
  await post('/api/messages', member, { content: 'Can ho tro' })
  expectStatus(await post(conversationUrl, admin, { content: 'Da nhan' }), 201)
  assert.equal((await get('/api/messages/unread-count', member)).body.count, 1)
  const messages = await get('/api/messages', member)
  assert.equal(messages.body.length, 2)
  assert.equal(messages.body[1].fromMe, false)
  assert.equal((await get('/api/messages/unread-count', member)).body.count, 0)
})

test('nhân viên khác trả lời vẫn nằm phía shop', async () => {
  const sale = await createUser('sale@test.com', 'SALE')
  await post('/api/messages', member, { content: 'Can ho tro' })
  expectStatus(await post(conversationUrl, admin, { content: 'Da nhan' }), 201)
  const messages = await get(conversationUrl, sale)
  assert.equal(messages.body[0].fromMe, false)
  assert.equal(messages.body[1].fromMe, true)
})

test('không trả lời được khách không tồn tại', async () => {
  expectStatus(await post('/api/admin/conversations/99999/messages', admin, { content: 'Hi' }), 400)
})

test('khách không thấy tin của nhau', async () => {
  await post('/api/messages', member, { content: 'Rieng tu' })
  assert.equal((await get('/api/messages', other)).body.length, 0)
})

test('API tin nhắn kiểm tra quyền', async () => {
  expectStatus(await get('/api/messages', null), 401)
  expectStatus(await get('/api/admin/conversations', member), 403)
  expectStatus(await post('/api/messages', admin, { content: 'Hi' }), 403)
})

test('khách nhắn thì admin có thông báo', async () => {
  await post('/api/messages', member, { content: 'Xin chao' })
  const result = await get('/api/notifications', admin)
  expectStatus(result, 200)
  assert.equal(result.body.items.length, 1)
  assert.equal(result.body.unreadCount, 1)
  assert.equal(result.body.items[0].read, false)
})

test('admin trả lời thì khách có thông báo', async () => {
  await post('/api/messages', member, { content: 'Xin chao' })
  await post(conversationUrl, admin, { content: 'Chao ban' })
  const result = await get('/api/notifications', member)
  assert.equal(result.body.items.length, 1)
  assert.equal(result.body.items[0].link, '/messages')
})

test('đọc một thông báo thì số chưa đọc giảm', async () => {
  await post('/api/messages', member, { content: 'Xin chao' })
  await post('/api/messages', member, { content: 'Hello 2' })
  assert.equal((await get('/api/notifications', admin)).body.unreadCount, 2)
  expectStatus(await patch('/api/notifications/1/read', admin), 200)
  assert.equal((await get('/api/notifications', admin)).body.unreadCount, 1)
})

test('đọc tất cả thông báo', async () => {
  await post('/api/messages', member, { content: 'Xin chao' })
  await post('/api/messages', member, { content: 'Hello 2' })
  expectStatus(await patch('/api/notifications/read-all', admin), 200)
  assert.equal((await get('/api/notifications', admin)).body.unreadCount, 0)
})

test('không đọc được thông báo của người khác', async () => {
  await post('/api/messages', member, { content: 'Xin chao' })
  expectStatus(await patch('/api/notifications/1/read', member), 404)
  expectStatus(await patch('/api/notifications/99999/read', admin), 404)
})

test('phân trang thông báo được kiểm tra', async () => {
  expectStatus(await get('/api/notifications?page=-1', member), 400)
  expectStatus(await get('/api/notifications?size=0', member), 400)
  expectStatus(await get('/api/notifications', null), 401)
})

test('khách gửi được tin dài đúng 1000 ký tự', async () => {
  await createUser('admin-dai@test.com', 'ADMIN')
  const customer = await createUser('khach-dai@test.com', 'MEMBER')
  expectStatus(await post('/api/messages', customer, { content: 'x'.repeat(1000) }), 201)
  expectStatus(await post('/api/messages', customer, { content: 'x'.repeat(1001) }), 400)
  assert.equal((await get('/api/messages', customer)).body[0].content.length, 1000)
})

import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createUser, db, expectStatus, get, post, remove, useApi } from './helpers.ts'

useApi()

const CHAT = '/api/admin/chat'
let admin: Row
let sale: Row
let tech: Row
let outsider: Row
let member: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  outsider = await createUser('sale2@test.com', 'SALE')
  member = await createUser('member@test.com', 'MEMBER')
})

async function openDirect(from: Row, to: Row): Promise<number> {
  const result = await post(CHAT + '/direct', from, { userId: to.user_id })
  expectStatus(result, 200)
  return result.body.id
}

async function createGroup(owner: Row, name: string, others: Row[]): Promise<number> {
  const result = await post(CHAT + '/groups', owner, { name: name, memberIds: others.map((user) => user.user_id) })
  expectStatus(result, 201)
  return result.body.id
}

async function say(user: Row, roomId: number, text: string): Promise<void> {
  expectStatus(await post(CHAT + '/rooms/' + roomId + '/messages', user, { content: text }), 201)
}

async function unreadOf(user: Row): Promise<number> {
  return (await get(CHAT + '/unread-count', user)).body.count
}

test('chat 1-1 dùng chung một phòng từ hai phía', async () => {
  const first = await openDirect(sale, tech)
  assert.equal(await openDirect(tech, sale), first)
  assert.equal(await openDirect(sale, tech), first)
  const rooms = await get(CHAT + '/rooms', sale)
  expectStatus(rooms, 200)
  assert.equal(rooms.body.length, 1)
  assert.equal(rooms.body[0].name, 'User tech@test.com')
  assert.equal(rooms.body[0].type, 'DIRECT')
  assert.equal((await get(CHAT + '/rooms', tech)).body[0].name, 'User sale@test.com')
})

test('chỉ chat được với nhân viên đang hoạt động', async () => {
  expectStatus(await post(CHAT + '/direct', sale, { userId: member.user_id }), 400)
  expectStatus(await post(CHAT + '/direct', sale, { userId: sale.user_id }), 400)
  expectStatus(await post(CHAT + '/direct', sale, { userId: 99999 }), 400)
  await db.execute("UPDATE users SET status = 'BANNED' WHERE user_id = ?", [outsider.user_id])
  expectStatus(await post(CHAT + '/direct', sale, { userId: outsider.user_id }), 400)
  const staff = await get(CHAT + '/staff', sale)
  expectStatus(staff, 200)
  assert.equal(staff.body.length, 2)
})

test('khách không dùng được chat nội bộ', async () => {
  expectStatus(await get(CHAT + '/rooms', member), 403)
  expectStatus(await get(CHAT + '/staff', member), 403)
  expectStatus(await get(CHAT + '/unread-count', member), 403)
})

test('người ngoài không đọc hoặc gửi được', async () => {
  const roomId = await openDirect(sale, tech)
  await say(sale, roomId, 'Xin chao')
  expectStatus(await get(CHAT + '/rooms/' + roomId + '/messages', outsider), 403)
  expectStatus(await post(CHAT + '/rooms/' + roomId + '/messages', outsider, { content: 'chen ngang' }), 403)
  expectStatus(await get(CHAT + '/rooms/99999/messages', sale), 404)
})

test('mở phòng thì hết tin chưa đọc, không tính tin của mình', async () => {
  const roomId = await openDirect(sale, tech)
  await say(sale, roomId, 'Lap may don 12 nhe')
  await say(sale, roomId, 'Gap giup minh')
  assert.equal(await unreadOf(sale), 0)
  assert.equal(await unreadOf(tech), 2)
  const rooms = await get(CHAT + '/rooms', tech)
  assert.equal(rooms.body[0].unreadCount, 2)
  assert.equal(rooms.body[0].lastMessage, 'Gap giup minh')
  const messages = await get(CHAT + '/rooms/' + roomId + '/messages', tech)
  expectStatus(messages, 200)
  assert.equal(messages.body.length, 2)
  assert.equal(messages.body[0].content, 'Lap may don 12 nhe')
  assert.equal(messages.body[0].fromMe, false)
  assert.equal(messages.body[0].senderName, 'User sale@test.com')
  assert.equal(await unreadOf(tech), 0)
  await say(tech, roomId, 'Da nhan')
  assert.equal(await unreadOf(tech), 0)
  assert.equal(await unreadOf(sale), 1)
})

test('độ dài tin nhắn được kiểm tra', async () => {
  const url = CHAT + '/rooms/' + (await openDirect(sale, tech)) + '/messages'
  expectStatus(await post(url, sale, { content: '   ' }), 400)
  expectStatus(await post(url, sale, { content: 'x'.repeat(1001) }), 400, 32004)
  expectStatus(await post(url, sale, { content: 'x'.repeat(1000) }), 201)
})

test('nhóm cần tên và nhân viên khác đang hoạt động', async () => {
  const url = CHAT + '/groups'
  expectStatus(await post(url, sale, { name: 'A', memberIds: [tech.user_id] }), 400)
  expectStatus(await post(url, sale, { name: 'Nhom ban hang', memberIds: [] }), 400)
  expectStatus(await post(url, sale, { name: 'Nhom ban hang', memberIds: [sale.user_id] }), 400)
  expectStatus(await post(url, sale, { name: 'Nhom ban hang', memberIds: [member.user_id] }), 400)
  const roomId = await createGroup(sale, 'Nhom ban hang', [tech, admin, tech])
  const room = (await get(CHAT + '/rooms', admin)).body[0]
  assert.equal(room.name, 'Nhom ban hang')
  assert.equal(room.type, 'GROUP')
  assert.equal(room.members.length, 3)
  assert.equal(room.canManage, false)
  assert.equal((await get(CHAT + '/rooms', sale)).body[0].canManage, true)
  await say(admin, roomId, 'Chao ca nhom')
  const seenByTech = await get(CHAT + '/rooms/' + roomId + '/messages', tech)
  assert.ok(seenByTech.body[0].senderName.includes('admin@test.com'))
})

test('chỉ người tạo nhóm quản lý thành viên', async () => {
  const roomId = await createGroup(sale, 'Nhom lap rap', [tech])
  const url = CHAT + '/rooms/' + roomId + '/members'
  expectStatus(await post(url, tech, { userIds: [admin.user_id] }), 403)
  expectStatus(await post(url, sale, { userIds: [member.user_id] }), 400)
  const added = await post(url, sale, { userIds: [admin.user_id] })
  expectStatus(added, 200)
  assert.equal(added.body.members.length, 3)
  expectStatus(await get(CHAT + '/rooms/' + roomId + '/messages', admin), 200)
  expectStatus(await remove(url + '/' + admin.user_id, tech), 403)
  expectStatus(await remove(url + '/' + sale.user_id, sale), 400)
  const removed = await remove(url + '/' + admin.user_id, sale)
  expectStatus(removed, 200)
  assert.equal(removed.body.members.length, 2)
  expectStatus(await get(CHAT + '/rooms/' + roomId + '/messages', admin), 403)
})

test('thành viên rời được nhóm, người tạo và chat 1-1 thì không', async () => {
  const roomId = await createGroup(sale, 'Nhom lap rap', [tech, admin])
  expectStatus(await post(CHAT + '/rooms/' + roomId + '/leave', sale), 400)
  expectStatus(await post(CHAT + '/rooms/' + roomId + '/leave', tech), 204)
  expectStatus(await get(CHAT + '/rooms/' + roomId + '/messages', tech), 403)
  assert.equal((await get(CHAT + '/rooms', tech)).body.length, 0)
  const directId = await openDirect(sale, admin)
  expectStatus(await post(CHAT + '/rooms/' + directId + '/leave', sale), 400)
  expectStatus(await post(CHAT + '/rooms/' + directId + '/members', sale, { userIds: [tech.user_id] }), 400)
})

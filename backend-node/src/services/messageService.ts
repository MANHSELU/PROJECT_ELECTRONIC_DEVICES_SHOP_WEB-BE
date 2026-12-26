import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { notifyAllAdmins, notifyUser } from './notificationService.ts'

const MAX_CONTENT_LENGTH = 1000

function checkContent(content: string | null): string {
  const text = (content ?? '').trim()
  if (text === '' || text.length > MAX_CONTENT_LENGTH) {
    throw new AppException('MESSAGE_CONTENT_INVALID')
  }
  return text
}

async function findMember(memberId: number): Promise<Row> {
  const member = await findOne("SELECT * FROM users WHERE user_id = ? AND role = 'MEMBER'", [memberId])
  if (member === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  return member
}

async function saveMessage(senderId: number, receiverId: number, content: string) {
  const createdAt = now()
  const id = await insert('messages', {
    sender_id: senderId,
    reciever_id: receiverId,
    content: content,
    create_at: createdAt,
    is_read: false,
  })
  return { id: id, content: content, createdAt: createdAt, fromMe: true }
}

async function getMessageList(memberId: number, viewedByMember: boolean) {
  const messages = await findAll('SELECT * FROM messages WHERE sender_id = ? OR reciever_id = ? ORDER BY create_at ASC, id ASC', [memberId, memberId])
  const result = []
  for (const message of messages) {
    const sentByMember = message.sender_id === memberId
    result.push({
      id: message.id,
      content: message.content,
      createdAt: message.create_at,
      fromMe: sentByMember === viewedByMember,
    })
  }
  return result
}

export async function getMyMessages(memberId: number) {
  await execute('UPDATE messages SET is_read = true WHERE reciever_id = ? AND is_read = false', [memberId])
  return await getMessageList(memberId, true)
}

export async function sendFromMember(member: Row, content: string | null) {
  const text = checkContent(content)
  const admin = await findOne("SELECT * FROM users WHERE role = 'ADMIN' ORDER BY user_id ASC LIMIT 1")
  if (admin === null) {
    throw new AppException('MESSAGE_NO_ADMIN')
  }
  const saved = await saveMessage(member.user_id, admin.user_id, text)
  await notifyAllAdmins('Tin nhắn mới', member.user_name + ' vừa nhắn cho shop', '/admin/messages')
  return saved
}

export async function getMyUnreadCount(memberId: number) {
  const row = await findOne('SELECT COUNT(*) AS total FROM messages WHERE reciever_id = ? AND is_read = false', [memberId])
  return { count: row?.total ?? 0 }
}

async function toConversation(member: Row) {
  const latest = await findOne('SELECT * FROM messages WHERE sender_id = ? OR reciever_id = ? ORDER BY create_at DESC, id DESC LIMIT 1', [
    member.user_id,
    member.user_id,
  ])
  const unread = await findOne('SELECT COUNT(*) AS total FROM messages WHERE sender_id = ? AND is_read = false', [member.user_id])
  return {
    userId: member.user_id,
    userName: member.user_name,
    email: member.email,
    lastMessage: latest?.content ?? null,
    lastAt: latest?.create_at ?? '',
    unreadCount: unread?.total ?? 0,
  }
}

export async function getConversations() {
  const members = await findAll(
    "SELECT * FROM users u WHERE u.role = 'MEMBER' AND EXISTS (SELECT 1 FROM messages m WHERE m.sender_id = u.user_id OR m.reciever_id = u.user_id) ORDER BY u.user_id ASC",
  )
  const result = []
  for (const member of members) {
    result.push(await toConversation(member))
  }
  result.sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  return result
}

export async function getConversationMessages(memberId: number) {
  await findMember(memberId)
  await execute('UPDATE messages SET is_read = true WHERE sender_id = ? AND is_read = false', [memberId])
  return await getMessageList(memberId, false)
}

export async function sendFromAdmin(adminId: number, memberId: number, content: string | null) {
  const text = checkContent(content)
  const member = await findMember(memberId)
  const saved = await saveMessage(adminId, member.user_id, text)
  await notifyUser(member.user_id, 'Shop đã trả lời bạn', 'Bạn có tin nhắn mới từ shop', '/messages')
  return saved
}

export async function getAdminUnreadCount() {
  const row = await findOne(
    "SELECT COUNT(*) AS total FROM messages m JOIN users u ON u.user_id = m.sender_id WHERE u.role = 'MEMBER' AND m.is_read = false",
  )
  return { count: row?.total ?? 0 }
}

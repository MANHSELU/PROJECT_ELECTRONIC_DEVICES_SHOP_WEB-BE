import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { MAX_NAME, requireText } from '../utils/inputRules.ts'

const MAX_MEMBERS = 50
const MAX_MESSAGES = 200
const MAX_MESSAGE_LENGTH = 1000
const STAFF_ROLES = ['ADMIN', 'SALE', 'TECHNICIAN']

type Ids = (number | null)[] | null

async function findActiveStaff(userId: number): Promise<Row> {
  const user = await findOne('SELECT * FROM users WHERE user_id = ?', [userId])
  if (user === null || !STAFF_ROLES.includes(user.role) || user.status !== 'ACTIVE') {
    throw new AppException('CHAT_STAFF_INVALID')
  }
  return user
}

async function findRoom(roomId: number): Promise<Row> {
  const room = await findOne('SELECT * FROM chat_room WHERE id = ?', [roomId])
  if (room === null) {
    throw new AppException('CHAT_ROOM_NOT_FOUND')
  }
  return room
}

async function findMembership(roomId: number, userId: number): Promise<Row> {
  const member = await findOne('SELECT * FROM chat_member WHERE room_id = ? AND user_id = ?', [roomId, userId])
  if (member === null) {
    throw new AppException('CHAT_NOT_MEMBER')
  }
  return member
}

async function findMembersOfRoom(roomId: number): Promise<Row[]> {
  return await findAll(
    'SELECT m.user_id, m.last_read_id, u.user_name, u.role FROM chat_member m JOIN users u ON u.user_id = m.user_id WHERE m.room_id = ? ORDER BY m.id ASC',
    [roomId],
  )
}

async function findLatestMessages(roomId: number, limit: number): Promise<Row[]> {
  return await findAll(
    'SELECT c.*, u.user_name FROM chat_message c JOIN users u ON u.user_id = c.sender_id WHERE c.room_id = ? ORDER BY c.id DESC LIMIT ?',
    [roomId, limit],
  )
}

async function countUnread(roomId: number, lastReadId: number, userId: number): Promise<number> {
  const row = await findOne('SELECT COUNT(*) AS total FROM chat_message WHERE room_id = ? AND id > ? AND sender_id <> ?', [roomId, lastReadId, userId])
  return row?.total ?? 0
}

function checkOwnerOfGroup(room: Row, userId: number): void {
  if (room.type === 'DIRECT') {
    throw new AppException('CHAT_ROOM_FIXED')
  }
  if (room.created_by !== userId) {
    throw new AppException('CHAT_NOT_OWNER')
  }
}

async function addMember(roomId: number, userId: number): Promise<void> {
  await insert('chat_member', { room_id: roomId, user_id: userId, last_read_id: 0, joined_at: now() })
}

async function toRoomDTO(room: Row, myId: number) {
  const members = []
  let directName = ''
  let myLastRead = 0
  for (const member of await findMembersOfRoom(room.id)) {
    members.push({ userId: member.user_id, name: member.user_name, role: member.role })
    if (member.user_id === myId) {
      myLastRead = member.last_read_id ?? 0
    } else {
      directName = member.user_name
    }
  }
  const latest = await findLatestMessages(room.id, 1)
  let lastMessage = ''
  let lastSenderName = ''
  let lastAt = room.created_at
  if (latest.length > 0) {
    lastMessage = latest[0].content
    lastSenderName = latest[0].user_name
    lastAt = latest[0].created_at
  }
  return {
    id: room.id,
    type: room.type,
    name: room.type === 'DIRECT' ? directName : room.name,
    creatorId: room.created_by,
    myId: myId,
    canManage: room.type === 'GROUP' && room.created_by === myId,
    members: members,
    lastMessage: lastMessage,
    lastSenderName: lastSenderName,
    lastAt: lastAt,
    unreadCount: await countUnread(room.id, myLastRead, myId),
  }
}

function toMessageDTO(message: Row, myId: number) {
  return {
    id: message.id,
    content: message.content,
    createdAt: message.created_at,
    fromMe: message.sender_id === myId,
    senderName: message.user_name,
  }
}

export async function listStaff(myId: number) {
  const result = []
  for (const role of STAFF_ROLES) {
    const users = await findAll("SELECT * FROM users WHERE role = ? AND status = 'ACTIVE' AND user_id <> ? ORDER BY user_id ASC", [role, myId])
    for (const user of users) {
      result.push({ id: user.user_id, name: user.user_name, role: user.role })
    }
  }
  return result
}

export async function openDirect(myId: number, userId: number | null) {
  if (userId === null || userId === myId) {
    throw new AppException('CHAT_STAFF_INVALID')
  }
  await findActiveStaff(userId)
  const key = Math.min(myId, userId) + '-' + Math.max(myId, userId)
  return await transaction(async () => {
    const existed = await findOne('SELECT * FROM chat_room WHERE direct_key = ?', [key])
    if (existed !== null) {
      return await toRoomDTO(existed, myId)
    }
    const roomId = await insert('chat_room', { type: 'DIRECT', direct_key: key, created_by: myId, created_at: now() })
    await addMember(roomId, myId)
    await addMember(roomId, userId)
    return await toRoomDTO(await findRoom(roomId), myId)
  })
}

export async function createGroup(myId: number, groupName: string | null, memberIds: Ids) {
  if (memberIds === null) {
    throw new AppException('CHAT_GROUP_INVALID')
  }
  const name = requireText(groupName, 'Tên nhóm', 2, MAX_NAME)
  const others: number[] = []
  for (const memberId of memberIds) {
    if (memberId === null || memberId === myId || others.includes(memberId)) {
      continue
    }
    await findActiveStaff(memberId)
    others.push(memberId)
  }
  if (others.length === 0 || others.length + 1 > MAX_MEMBERS) {
    throw new AppException('CHAT_GROUP_INVALID')
  }
  return await transaction(async () => {
    const roomId = await insert('chat_room', { type: 'GROUP', name: name, created_by: myId, created_at: now() })
    await addMember(roomId, myId)
    for (const userId of others) {
      await addMember(roomId, userId)
    }
    return await toRoomDTO(await findRoom(roomId), myId)
  })
}

export async function listRooms(myId: number) {
  const rows = await findAll('SELECT r.* FROM chat_member m JOIN chat_room r ON r.id = m.room_id WHERE m.user_id = ? ORDER BY m.id ASC', [myId])
  const rooms = []
  for (const row of rows) {
    rooms.push(await toRoomDTO(row, myId))
  }
  rooms.sort((a, b) => b.lastAt.localeCompare(a.lastAt))
  return rooms
}

export async function getMessages(myId: number, roomId: number) {
  await findRoom(roomId)
  const member = await findMembership(roomId, myId)
  const latest = await findLatestMessages(roomId, MAX_MESSAGES)
  if (latest.length > 0 && latest[0].id > (member.last_read_id ?? 0)) {
    await execute('UPDATE chat_member SET last_read_id = ? WHERE id = ?', [latest[0].id, member.id])
  }
  const result = []
  for (let i = latest.length - 1; i >= 0; i--) {
    result.push(toMessageDTO(latest[i], myId))
  }
  return result
}

export async function sendMessage(me: Row, roomId: number, content: string | null) {
  await findRoom(roomId)
  const member = await findMembership(roomId, me.user_id)
  const text = (content ?? '').trim()
  if (text === '' || text.length > MAX_MESSAGE_LENGTH) {
    throw new AppException('CHAT_MESSAGE_INVALID')
  }
  const message: Row = { room_id: roomId, sender_id: me.user_id, content: text, created_at: now() }
  await transaction(async () => {
    message.id = await insert('chat_message', message)
    await execute('UPDATE chat_member SET last_read_id = ? WHERE id = ?', [message.id, member.id])
  })
  message.user_name = me.user_name
  return toMessageDTO(message, me.user_id)
}

export async function addMembers(myId: number, roomId: number, userIds: Ids) {
  const room = await findRoom(roomId)
  await findMembership(roomId, myId)
  checkOwnerOfGroup(room, myId)
  if (userIds === null || userIds.length === 0) {
    throw new AppException('CHAT_GROUP_INVALID')
  }
  return await transaction(async () => {
    const current: number[] = []
    for (const member of await findMembersOfRoom(roomId)) {
      current.push(member.user_id)
    }
    let total = current.length
    for (const userId of userIds) {
      if (userId === null || current.includes(userId)) {
        continue
      }
      await findActiveStaff(userId)
      await addMember(roomId, userId)
      total = total + 1
      if (total > MAX_MEMBERS) {
        throw new AppException('CHAT_GROUP_INVALID')
      }
    }
    return await toRoomDTO(room, myId)
  })
}

export async function removeMember(myId: number, roomId: number, userId: number) {
  const room = await findRoom(roomId)
  await findMembership(roomId, myId)
  checkOwnerOfGroup(room, myId)
  if (userId === myId) {
    throw new AppException('CHAT_OWNER_CANNOT_LEAVE')
  }
  const target = await findMembership(roomId, userId)
  await execute('DELETE FROM chat_member WHERE id = ?', [target.id])
  return await toRoomDTO(room, myId)
}

export async function leaveRoom(myId: number, roomId: number): Promise<void> {
  const room = await findRoom(roomId)
  const member = await findMembership(roomId, myId)
  if (room.type === 'DIRECT') {
    throw new AppException('CHAT_ROOM_FIXED')
  }
  if (room.created_by === myId) {
    throw new AppException('CHAT_OWNER_CANNOT_LEAVE')
  }
  await execute('DELETE FROM chat_member WHERE id = ?', [member.id])
}

export async function getUnreadCount(myId: number) {
  let total = 0
  for (const member of await findAll('SELECT * FROM chat_member WHERE user_id = ?', [myId])) {
    total = total + (await countUnread(member.room_id, member.last_read_id ?? 0, myId))
  }
  return { count: total }
}

import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import {
  addMembers,
  createGroup,
  getMessages,
  getUnreadCount,
  leaveRoom,
  listRooms,
  listStaff,
  openDirect,
  removeMember,
  sendMessage,
} from '../services/chatService.ts'
import { intBody, intListBody, textBody } from '../utils/accountBody.ts'
import { idParam } from '../utils/params.ts'

export const staffChatRoutes = Router()

const allowStaff = allow('ADMIN', 'SALE', 'TECHNICIAN')

staffChatRoutes.get('/api/admin/chat/staff', allowStaff, async (req, res) => {
  res.json(await listStaff(req.user.user_id))
})

staffChatRoutes.get('/api/admin/chat/rooms', allowStaff, async (req, res) => {
  res.json(await listRooms(req.user.user_id))
})

staffChatRoutes.post('/api/admin/chat/direct', allowStaff, requireBody, async (req, res) => {
  res.json(await openDirect(req.user.user_id, intBody(req.body.userId, 'userId')))
})

staffChatRoutes.post('/api/admin/chat/groups', allowStaff, requireBody, async (req, res) => {
  const name = textBody(req.body.name, 'name')
  const memberIds = intListBody(req.body.memberIds, 'memberIds')
  res.status(201).json(await createGroup(req.user.user_id, name, memberIds))
})

staffChatRoutes.get('/api/admin/chat/rooms/:roomId/messages', allowStaff, async (req, res) => {
  res.json(await getMessages(req.user.user_id, idParam(req, 'roomId')))
})

staffChatRoutes.post('/api/admin/chat/rooms/:roomId/messages', allowStaff, requireBody, async (req, res) => {
  const content = textBody(req.body.content, 'content')
  res.status(201).json(await sendMessage(req.user, idParam(req, 'roomId'), content))
})

staffChatRoutes.post('/api/admin/chat/rooms/:roomId/members', allowStaff, requireBody, async (req, res) => {
  const userIds = intListBody(req.body.userIds, 'userIds')
  res.json(await addMembers(req.user.user_id, idParam(req, 'roomId'), userIds))
})

staffChatRoutes.delete('/api/admin/chat/rooms/:roomId/members/:userId', allowStaff, async (req, res) => {
  res.json(await removeMember(req.user.user_id, idParam(req, 'roomId'), idParam(req, 'userId')))
})

staffChatRoutes.post('/api/admin/chat/rooms/:roomId/leave', allowStaff, async (req, res) => {
  await leaveRoom(req.user.user_id, idParam(req, 'roomId'))
  res.status(204).end()
})

staffChatRoutes.get('/api/admin/chat/unread-count', allowStaff, async (req, res) => {
  res.json(await getUnreadCount(req.user.user_id))
})

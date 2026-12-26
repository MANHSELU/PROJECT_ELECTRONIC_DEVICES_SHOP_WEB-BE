import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import {
  getAdminUnreadCount,
  getConversationMessages,
  getConversations,
  getMyMessages,
  getMyUnreadCount,
  sendFromAdmin,
  sendFromMember,
} from '../services/messageService.ts'
import { textBody } from '../utils/accountBody.ts'
import { idParam } from '../utils/params.ts'

export const messageRoutes = Router()

messageRoutes.get('/api/messages', allow('MEMBER'), async (req, res) => {
  res.json(await getMyMessages(req.user.user_id))
})

messageRoutes.post('/api/messages', allow('MEMBER'), requireBody, async (req, res) => {
  res.status(201).json(await sendFromMember(req.user, textBody(req.body.content, 'content')))
})

messageRoutes.get('/api/messages/unread-count', allow('MEMBER'), async (req, res) => {
  res.json(await getMyUnreadCount(req.user.user_id))
})

messageRoutes.get('/api/admin/conversations', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getConversations())
})

messageRoutes.get('/api/admin/conversations/:userId/messages', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getConversationMessages(idParam(req, 'userId')))
})

messageRoutes.post('/api/admin/conversations/:userId/messages', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  const content = textBody(req.body.content, 'content')
  res.status(201).json(await sendFromAdmin(req.user.user_id, idParam(req, 'userId'), content))
})

messageRoutes.get('/api/admin/messages/unread-count', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getAdminUnreadCount())
})

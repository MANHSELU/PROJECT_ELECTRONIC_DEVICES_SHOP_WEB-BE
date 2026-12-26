import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { getMyNotifications, markAllRead, markRead } from '../services/notificationService.ts'
import { idParam, intQuery } from '../utils/params.ts'

export const notificationRoutes = Router()

const allowAll = allow('MEMBER', 'ADMIN', 'SALE', 'TECHNICIAN')

notificationRoutes.get('/api/notifications', allowAll, async (req, res) => {
  res.json(await getMyNotifications(req.user.user_id, intQuery(req, 'page', 0), intQuery(req, 'size', 10)))
})

notificationRoutes.patch('/api/notifications/read-all', allowAll, async (req, res) => {
  await markAllRead(req.user.user_id)
  res.status(200).end()
})

notificationRoutes.patch('/api/notifications/:id/read', allowAll, async (req, res) => {
  await markRead(req.user.user_id, idParam(req))
  res.status(200).end()
})

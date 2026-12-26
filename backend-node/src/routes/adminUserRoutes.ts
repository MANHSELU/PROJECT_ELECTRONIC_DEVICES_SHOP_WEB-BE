import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { banUser, changeRole, createStaff, getUsers, unbanUser } from '../services/adminUserService.ts'
import { textBody } from '../utils/accountBody.ts'
import { idParam, intQuery, textQuery } from '../utils/params.ts'

export const adminUserRoutes = Router()

adminUserRoutes.get('/api/admin/users', allow('ADMIN'), async (req, res) => {
  res.json(await getUsers(textQuery(req, 'keyword'), textQuery(req, 'status'), intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

adminUserRoutes.patch('/api/admin/users/:id/ban', allow('ADMIN'), async (req, res) => {
  await banUser(idParam(req), req.user.user_id)
  res.json({ message: 'Đã khóa người dùng' })
})

adminUserRoutes.patch('/api/admin/users/:id/unban', allow('ADMIN'), async (req, res) => {
  await unbanUser(idParam(req))
  res.json({ message: 'Đã mở khóa người dùng' })
})

adminUserRoutes.patch('/api/admin/users/:id/role', allow('ADMIN'), requireBody, async (req, res) => {
  res.json(await changeRole(idParam(req), textBody(req.body.role, 'role'), req.user.user_id))
})

adminUserRoutes.post('/api/admin/staff', allow('ADMIN'), requireBody, async (req, res) => {
  const request = {
    name: textBody(req.body.name, 'name'),
    email: textBody(req.body.email, 'email'),
    password: textBody(req.body.password, 'password'),
    role: textBody(req.body.role, 'role'),
  }
  res.status(201).json(await createStaff(request))
})

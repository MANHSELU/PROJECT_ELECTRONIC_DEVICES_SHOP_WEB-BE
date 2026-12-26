import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { getDashboard } from '../services/dashboardService.ts'
import { intQuery } from '../utils/params.ts'

export const dashboardRoutes = Router()

dashboardRoutes.get('/api/admin/dashboard', allow('ADMIN'), async (req, res) => {
  res.json(await getDashboard(intQuery(req, 'days', 30)))
})

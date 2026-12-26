import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { getOverview } from '../services/saleOverviewService.ts'
import { intQueryOrNull } from '../utils/bodyValues.ts'
import { textQuery } from '../utils/params.ts'

export const overviewRoutes = Router()

overviewRoutes.get('/api/admin/overview', allow('ADMIN', 'SALE'), async (req, res) => {
  let period = textQuery(req, 'period')
  if (period === null || period === '') {
    period = '30d'
  }
  res.json(await getOverview(req.user, period, intQueryOrNull(req, 'staffId')))
})

import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { closeCurrentShift, getCurrentShift, getShift, openShift, searchShifts } from '../services/cashShiftService.ts'
import { intQueryOrNull, textBody } from '../utils/bodyValues.ts'
import { dateQuery, idParam, intQuery, numberBody } from '../utils/params.ts'

export const cashShiftRoutes = Router()

cashShiftRoutes.get('/api/admin/shifts/current', allow('ADMIN', 'SALE'), async (req, res) => {
  const shift = await getCurrentShift(req.user)
  if (shift === null) {
    res.status(204).end()
    return
  }
  res.json(shift)
})

cashShiftRoutes.post('/api/admin/shifts/open', allow('SALE'), async (req, res) => {
  res.status(201).json(await openShift(req.user, numberBody(req.body?.openingCash, 'openingCash')))
})

cashShiftRoutes.post('/api/admin/shifts/current/close', allow('SALE'), async (req, res) => {
  const countedCash = numberBody(req.body?.countedCash, 'countedCash')
  res.json(await closeCurrentShift(req.user, countedCash, textBody(req.body?.note, 'note')))
})

cashShiftRoutes.get('/api/admin/shifts', allow('ADMIN', 'SALE'), async (req, res) => {
  const staffId = intQueryOrNull(req, 'staffId')
  const from = dateQuery(req, 'from')
  const to = dateQuery(req, 'to')
  res.json(await searchShifts(req.user, staffId, from, to, intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

cashShiftRoutes.get('/api/admin/shifts/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getShift(idParam(req), req.user))
})

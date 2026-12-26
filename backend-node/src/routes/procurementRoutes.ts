import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { arrive, listProcurements, updateProcurement } from '../services/procurementService.ts'
import { dateBody } from '../utils/bodyFields.ts'
import { intBody, intQueryOrNull, textBody } from '../utils/bodyValues.ts'
import { idParam, intQuery, numberBody, textQuery } from '../utils/params.ts'

export const procurementRoutes = Router()

procurementRoutes.get('/api/admin/procurements', allow('ADMIN', 'SALE'), async (req, res) => {
  const supplierId = intQueryOrNull(req, 'supplierId')
  const orderId = intQueryOrNull(req, 'orderId')
  res.json(await listProcurements(textQuery(req, 'status'), supplierId, orderId, intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

procurementRoutes.patch('/api/admin/procurements/:id', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  const request = {
    supplierId: intBody(req.body.supplierId, 'supplierId'),
    purchasePrice: numberBody(req.body.purchasePrice, 'purchasePrice'),
    status: textBody(req.body.status, 'status'),
    expectedDate: dateBody(req.body.expectedDate, 'expectedDate'),
    note: textBody(req.body.note, 'note'),
  }
  res.json(await updateProcurement(idParam(req), request, req.user))
})

procurementRoutes.post('/api/admin/procurements/:id/arrive', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await arrive(idParam(req), req.user))
})

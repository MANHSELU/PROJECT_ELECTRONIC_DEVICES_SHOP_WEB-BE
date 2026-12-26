import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { claim, finish, listJobs, reportIssue, start } from '../services/assemblyService.ts'
import { intBody, textBody } from '../utils/bodyValues.ts'
import { idParam } from '../utils/params.ts'

export const assemblyRoutes = Router()

assemblyRoutes.get('/api/tech/jobs', allow('ADMIN', 'SALE', 'TECHNICIAN'), async (req, res) => {
  res.json(await listJobs())
})

assemblyRoutes.post('/api/tech/jobs/:orderId/claim', allow('TECHNICIAN'), async (req, res) => {
  res.json(await claim(idParam(req, 'orderId'), req.user))
})

assemblyRoutes.post('/api/tech/jobs/:orderId/start', allow('TECHNICIAN'), async (req, res) => {
  res.json(await start(idParam(req, 'orderId'), req.user))
})

assemblyRoutes.post('/api/tech/jobs/:orderId/finish', allow('TECHNICIAN'), async (req, res) => {
  res.json(await finish(idParam(req, 'orderId'), textBody(req.body?.note, 'note'), req.user))
})

assemblyRoutes.post('/api/tech/jobs/:orderId/report-issue', allow('TECHNICIAN'), async (req, res) => {
  let request = null
  if (req.body !== undefined) {
    request = {
      orderDetailId: intBody(req.body.orderDetailId, 'orderDetailId'),
      quantity: intBody(req.body.quantity, 'quantity'),
      note: textBody(req.body.note, 'note'),
    }
  }
  res.json(await reportIssue(idParam(req, 'orderId'), request, req.user))
})

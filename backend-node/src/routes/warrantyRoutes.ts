import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { lookupWarranty } from '../services/warrantyLookupService.ts'
import { changeStatus, createTicket, getTicket, listTickets, listTicketsOfMyOrder } from '../services/warrantyService.ts'
import { idParam, intQuery, textQuery } from '../utils/params.ts'

export const warrantyRoutes = Router()

warrantyRoutes.get('/api/admin/warranties/lookup', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await lookupWarranty(textQuery(req, 'keyword')))
})

warrantyRoutes.get('/api/admin/warranties', allow('ADMIN', 'SALE', 'TECHNICIAN'), async (req, res) => {
  const page = intQuery(req, 'page', 0)
  const size = intQuery(req, 'size', 20)
  res.json(await listTickets(textQuery(req, 'status'), textQuery(req, 'keyword'), page, size))
})

warrantyRoutes.get('/api/admin/warranties/:id', allow('ADMIN', 'SALE', 'TECHNICIAN'), async (req, res) => {
  res.json(await getTicket(idParam(req)))
})

warrantyRoutes.post('/api/admin/warranties', allow('SALE'), requireBody, async (req, res) => {
  res.status(201).json(await createTicket(req.user, req.body))
})

warrantyRoutes.post('/api/admin/warranties/:id/status', allow('SALE', 'TECHNICIAN'), requireBody, async (req, res) => {
  res.json(await changeStatus(idParam(req), req.user, req.body))
})

warrantyRoutes.get('/api/orders/:id/warranties', allow('MEMBER'), async (req, res) => {
  res.json(await listTicketsOfMyOrder(req.user, idParam(req)))
})

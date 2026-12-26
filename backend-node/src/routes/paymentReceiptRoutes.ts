import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import {
  cancelReceipt,
  createReceipt,
  getOrderReceipts,
  getReceipt,
  RECEIPT_METHODS,
  RECEIPT_TYPES,
  searchReceipts,
} from '../services/paymentReceiptService.ts'
import { enumBody } from '../utils/bodyFields.ts'
import { intQueryOrNull, textBody } from '../utils/bodyValues.ts'
import { dateQuery, enumQuery, idParam, intQuery, numberBody, textQuery } from '../utils/params.ts'

export const paymentReceiptRoutes = Router()

paymentReceiptRoutes.get('/api/admin/orders/:id/receipts', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getOrderReceipts(idParam(req)))
})

paymentReceiptRoutes.post('/api/admin/orders/:id/receipts', allow('SALE'), async (req, res) => {
  const body = req.body ?? {}
  const request = {
    type: enumBody(body.type, 'type', RECEIPT_TYPES),
    method: enumBody(body.method, 'method', RECEIPT_METHODS),
    amount: numberBody(body.amount, 'amount'),
    note: textBody(body.note, 'note'),
  }
  res.status(201).json(await createReceipt(idParam(req), request, req.user.email))
})

paymentReceiptRoutes.get('/api/admin/receipts', allow('ADMIN', 'SALE'), async (req, res) => {
  const filter = {
    from: dateQuery(req, 'from'),
    to: dateQuery(req, 'to'),
    method: enumQuery(req, 'method', RECEIPT_METHODS),
    type: enumQuery(req, 'type', RECEIPT_TYPES),
    staffId: intQueryOrNull(req, 'staffId'),
    keyword: textQuery(req, 'keyword'),
  }
  res.json(await searchReceipts(filter, intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

paymentReceiptRoutes.get('/api/admin/receipts/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getReceipt(idParam(req)))
})

paymentReceiptRoutes.post('/api/admin/receipts/:id/cancel', allow('ADMIN'), async (req, res) => {
  res.json(await cancelReceipt(idParam(req), textBody(req.body?.reason, 'reason'), req.user))
})

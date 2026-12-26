import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { createVoucher, deleteVoucher, getActiveVouchers, getVouchers, updateVoucher, validateVoucher } from '../services/voucherService.ts'
import { textBody } from '../utils/bodyValues.ts'
import { idParam, intQuery, numberBody } from '../utils/params.ts'

export const voucherRoutes = Router()

voucherRoutes.get('/api/vouchers/active', async (req, res) => {
  res.json(await getActiveVouchers())
})

voucherRoutes.post('/api/vouchers/validate', allow('MEMBER'), requireBody, async (req, res) => {
  res.json(await validateVoucher(textBody(req.body.code, 'code'), numberBody(req.body.subtotal, 'subtotal')))
})

voucherRoutes.get('/api/admin/vouchers', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getVouchers(intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

voucherRoutes.post('/api/admin/vouchers', allow('ADMIN'), requireBody, async (req, res) => {
  res.status(201).json(await createVoucher(req.body))
})

voucherRoutes.patch('/api/admin/vouchers/:id', allow('ADMIN'), requireBody, async (req, res) => {
  res.json(await updateVoucher(idParam(req), req.body))
})

voucherRoutes.delete('/api/admin/vouchers/:id', allow('ADMIN'), async (req, res) => {
  await deleteVoucher(idParam(req))
  res.status(204).end()
})

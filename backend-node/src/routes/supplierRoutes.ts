import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { createSupplier, getSupplier, getSuppliers, updateSupplier } from '../services/supplierService.ts'
import { booleanQuery, idParam, textQuery } from '../utils/params.ts'

export const supplierRoutes = Router()

supplierRoutes.get('/api/admin/suppliers', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getSuppliers(textQuery(req, 'keyword'), booleanQuery(req, 'activeOnly') ?? false))
})

supplierRoutes.get('/api/admin/suppliers/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getSupplier(idParam(req)))
})

supplierRoutes.post('/api/admin/suppliers', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  res.status(201).json(await createSupplier(req.body))
})

supplierRoutes.patch('/api/admin/suppliers/:id', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  res.json(await updateSupplier(idParam(req), req.body))
})

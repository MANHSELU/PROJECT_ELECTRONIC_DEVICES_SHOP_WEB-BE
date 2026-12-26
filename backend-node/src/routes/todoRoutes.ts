import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { getTodo, searchCustomers } from '../services/counterOrderService.ts'
import { textQuery } from '../utils/params.ts'

export const todoRoutes = Router()

todoRoutes.get('/api/admin/todo', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getTodo())
})

todoRoutes.get('/api/admin/customers', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await searchCustomers(textQuery(req, 'keyword')))
})

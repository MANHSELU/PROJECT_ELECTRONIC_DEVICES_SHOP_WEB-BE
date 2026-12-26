import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { getFilters } from '../services/categoryFilterService.ts'
import { createCategory, deleteCategory, getCategoryTree, updateCategory } from '../services/categoryService.ts'
import { idParam } from '../utils/params.ts'

export const categoryRoutes = Router()

categoryRoutes.get('/api/categories', async (req, res) => {
  res.json(await getCategoryTree())
})

categoryRoutes.get('/api/categories/:id/filters', async (req, res) => {
  res.json(await getFilters(idParam(req)))
})

categoryRoutes.post('/api/admin/categories', allow('ADMIN'), requireBody, async (req, res) => {
  res.status(201).json(await createCategory(req.body))
})

categoryRoutes.patch('/api/admin/categories/:id', allow('ADMIN'), requireBody, async (req, res) => {
  res.json(await updateCategory(idParam(req), req.body))
})

categoryRoutes.delete('/api/admin/categories/:id', allow('ADMIN'), async (req, res) => {
  await deleteCategory(idParam(req))
  res.json({ message: 'Đã xóa danh mục' })
})

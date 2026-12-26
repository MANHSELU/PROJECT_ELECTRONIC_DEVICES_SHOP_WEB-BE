import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { checkBuild, getParts, getSlots } from '../services/pcBuilderService.ts'
import { createBuild, deleteBuild, getBuild, listBuilds, updateBuild } from '../services/pcBuildService.ts'
import { idParam, textQuery } from '../utils/params.ts'

export const pcBuilderRoutes = Router()

pcBuilderRoutes.get('/api/admin/pc-builds', allow('SALE'), async (req, res) => {
  res.json(await listBuilds(req.user))
})

pcBuilderRoutes.get('/api/admin/pc-builds/:id', allow('SALE'), async (req, res) => {
  res.json(await getBuild(req.user, idParam(req)))
})

pcBuilderRoutes.post('/api/admin/pc-builds', allow('SALE'), requireBody, async (req, res) => {
  res.status(201).json(await createBuild(req.user, req.body))
})

pcBuilderRoutes.put('/api/admin/pc-builds/:id', allow('SALE'), requireBody, async (req, res) => {
  res.json(await updateBuild(req.user, idParam(req), req.body))
})

pcBuilderRoutes.delete('/api/admin/pc-builds/:id', allow('SALE'), async (req, res) => {
  await deleteBuild(req.user, idParam(req))
  res.json({ message: 'Đã xóa cấu hình' })
})

pcBuilderRoutes.get('/api/admin/pc-builder/slots', allow('SALE'), async (req, res) => {
  res.json(await getSlots())
})

pcBuilderRoutes.get('/api/admin/pc-builder/parts', allow('SALE'), async (req, res) => {
  const slot = textQuery(req, 'slot')
  if (slot === null) {
    res.status(400).json({ message: 'Thiếu tham số slot' })
    return
  }
  res.json(await getParts(slot, textQuery(req, 'keyword'), textQuery(req, 'selected')))
})

pcBuilderRoutes.post('/api/admin/pc-builder/check', allow('SALE'), requireBody, async (req, res) => {
  res.json(await checkBuild(req.body))
})

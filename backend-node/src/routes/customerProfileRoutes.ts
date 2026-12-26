import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { addNote, getFollowUps, getProfile, searchProfiles, updateNote } from '../services/customerProfileService.ts'
import { idParam, intQuery, textQuery } from '../utils/params.ts'

export const customerProfileRoutes = Router()

customerProfileRoutes.get('/api/admin/customer-profiles', allow('ADMIN', 'SALE'), async (req, res) => {
  const page = intQuery(req, 'page', 0)
  const size = intQuery(req, 'size', 20)
  res.json(await searchProfiles(textQuery(req, 'keyword'), textQuery(req, 'sort'), page, size))
})

customerProfileRoutes.get('/api/admin/customer-profiles/:key', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getProfile(String(req.params.key)))
})

customerProfileRoutes.post('/api/admin/customer-profiles/:key/notes', allow('SALE'), requireBody, async (req, res) => {
  res.json(await addNote(req.user, String(req.params.key), req.body))
})

customerProfileRoutes.patch('/api/admin/customer-notes/:id', allow('SALE'), requireBody, async (req, res) => {
  res.json(await updateNote(req.user, idParam(req), req.body))
})

customerProfileRoutes.get('/api/admin/customer-follow-ups', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getFollowUps(req.user))
})

import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { getFavourites, toggleFavourite } from '../services/favouriteService.ts'
import { idParam } from '../utils/params.ts'

export const favouriteRoutes = Router()

favouriteRoutes.post('/api/favourites/:productId', allow('MEMBER'), async (req, res) => {
  res.json(await toggleFavourite(req.user.user_id, idParam(req, 'productId')))
})

favouriteRoutes.get('/api/favourites', allow('MEMBER'), async (req, res) => {
  res.json(await getFavourites(req.user.user_id))
})

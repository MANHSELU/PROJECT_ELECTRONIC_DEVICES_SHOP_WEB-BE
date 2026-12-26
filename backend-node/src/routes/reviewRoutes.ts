import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { deleteAnyReview, getAdminReviews } from '../services/adminReviewService.ts'
import { addReview, deleteReview, getLatestReviews, getReviews, updateReview } from '../services/reviewService.ts'
import { intQueryOrNull } from '../utils/bodyValues.ts'
import { idParam, intQuery } from '../utils/params.ts'

export const reviewRoutes = Router()

reviewRoutes.get('/api/products/:productId/reviews', async (req, res) => {
  res.json(await getReviews(idParam(req, 'productId'), intQuery(req, 'page', 0), intQuery(req, 'size', 10)))
})

reviewRoutes.get('/api/reviews/latest', async (req, res) => {
  res.json(await getLatestReviews(intQuery(req, 'limit', 6)))
})

reviewRoutes.post('/api/products/:productId/reviews', allow('MEMBER'), requireBody, async (req, res) => {
  res.status(201).json(await addReview(req.user.user_id, idParam(req, 'productId'), req.body))
})

reviewRoutes.patch('/api/reviews/:reviewId', allow('MEMBER'), requireBody, async (req, res) => {
  res.json(await updateReview(req.user.user_id, idParam(req, 'reviewId'), req.body))
})

reviewRoutes.delete('/api/reviews/:reviewId', allow('MEMBER'), async (req, res) => {
  await deleteReview(req.user.user_id, idParam(req, 'reviewId'))
  res.status(204).end()
})

reviewRoutes.get('/api/admin/reviews', allow('ADMIN', 'SALE'), async (req, res) => {
  const productId = intQueryOrNull(req, 'productId')
  const rating = intQueryOrNull(req, 'rating')
  res.json(await getAdminReviews(productId, rating, intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

reviewRoutes.delete('/api/admin/reviews/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  await deleteAnyReview(idParam(req))
  res.status(204).end()
})

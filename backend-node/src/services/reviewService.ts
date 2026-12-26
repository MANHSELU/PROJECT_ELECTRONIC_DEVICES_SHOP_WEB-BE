import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { intBody, textBody } from '../utils/bodyValues.ts'
import { now } from '../utils/dates.ts'
import { toPage } from '../utils/page.ts'

const REVIEW_SQL = 'SELECT r.*, u.user_name FROM reviews r JOIN users u ON u.user_id = r.user_id'

function toDTO(review: Row) {
  return {
    reviewId: review.review_id,
    userName: review.user_name,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.create_at,
    updatedAt: review.updated_at,
  }
}

function readRequest(body: any): { rating: number; comment: string | null } {
  const rating = intBody(body.rating, 'rating') ?? 0
  const comment = textBody(body.comment, 'comment')
  if (rating < 1 || rating > 5) {
    throw new AppException('INVALID_RATING')
  }
  return { rating: rating, comment: comment }
}

async function checkProduct(productId: number): Promise<void> {
  const product = await findOne('SELECT product_id FROM products WHERE product_id = ?', [productId])
  if (product === null) {
    throw new AppException('PRODUCT_NOT_EXISTED')
  }
}

async function findReview(reviewId: number): Promise<Row> {
  const review = await findOne(REVIEW_SQL + ' WHERE r.review_id = ?', [reviewId])
  if (review === null) {
    throw new AppException('REVIEW_NOT_FOUND')
  }
  return review
}

async function checkOwner(userId: number, reviewId: number): Promise<void> {
  const review = await findReview(reviewId)
  if (review.user_id !== userId) {
    throw new AppException('REVIEW_NOT_OWNER')
  }
}

export async function getReviews(productId: number, page: number, size: number) {
  await checkProduct(productId)
  if (page < 0) {
    page = 0
  }
  if (size < 1 || size > 50) {
    size = 10
  }
  const reviews = await findAll(REVIEW_SQL + ' WHERE r.product_id = ? ORDER BY r.create_at DESC, r.review_id DESC LIMIT ? OFFSET ?', [productId, size, page * size])
  const summary = await findOne('SELECT COUNT(*) AS total, AVG(rating) AS average FROM reviews WHERE product_id = ?', [productId])
  const total = summary?.total
  return {
    ...toPage(reviews.map(toDTO), page, size, total),
    averageRating: Math.round((summary?.average ?? 0) * 10) / 10,
    reviewCount: total,
  }
}

export async function addReview(userId: number, productId: number, body: any) {
  const request = readRequest(body)
  await checkProduct(productId)
  const delivered = await findOne(
    "SELECT d.order_detail_id FROM order_detail d JOIN orders o ON o.order_id = d.order_id WHERE o.user_id = ? AND d.product_id = ? AND o.status = 'DELIVERED' LIMIT 1",
    [userId, productId],
  )
  if (delivered === null) {
    throw new AppException('REVIEW_NOT_PURCHASED')
  }
  const oldReview = await findOne('SELECT review_id FROM reviews WHERE user_id = ? AND product_id = ?', [userId, productId])
  if (oldReview !== null) {
    throw new AppException('REVIEW_ALREADY_EXISTS')
  }
  const time = now()
  const id = await insert('reviews', {
    user_id: userId,
    product_id: productId,
    rating: request.rating,
    comment: request.comment,
    create_at: time,
    updated_at: time,
  })
  return toDTO(await findReview(id))
}

export async function updateReview(userId: number, reviewId: number, body: any) {
  const request = readRequest(body)
  await checkOwner(userId, reviewId)
  await execute('UPDATE reviews SET rating = ?, comment = ?, updated_at = ? WHERE review_id = ?', [request.rating, request.comment, now(), reviewId])
  return toDTO(await findReview(reviewId))
}

export async function deleteReview(userId: number, reviewId: number): Promise<void> {
  await checkOwner(userId, reviewId)
  await execute('DELETE FROM reviews WHERE review_id = ?', [reviewId])
}

export async function getLatestReviews(limit: number) {
  if (limit < 1 || limit > 12) {
    throw new AppException('LATEST_REVIEW_LIMIT_INVALID')
  }
  const reviews = await findAll(
    'SELECT r.*, u.user_name, p.product_name FROM reviews r JOIN users u ON u.user_id = r.user_id JOIN products p ON p.product_id = r.product_id' +
      " WHERE r.rating >= 4 AND r.comment IS NOT NULL AND TRIM(r.comment) <> '' ORDER BY r.create_at DESC, r.review_id DESC LIMIT ?",
    [limit],
  )
  return reviews.map((review) => ({
    reviewId: review.review_id,
    rating: review.rating,
    comment: review.comment,
    userName: review.user_name,
    productId: review.product_id,
    productName: review.product_name,
    createdAt: review.create_at,
  }))
}

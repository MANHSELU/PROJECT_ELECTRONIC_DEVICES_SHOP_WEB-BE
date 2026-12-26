import { execute, findAll, findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { toPage } from '../utils/page.ts'

function toDTO(review: Row) {
  return {
    reviewId: review.review_id,
    productId: review.product_id ?? 0,
    productName: review.product_name,
    userName: review.user_name,
    userEmail: review.email,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.create_at,
  }
}

export async function getAdminReviews(productId: number | null, rating: number | null, page: number, size: number) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('REVIEW_PAGING_INVALID')
  }
  let where = ' WHERE 1 = 1'
  const params: number[] = []
  if (productId !== null) {
    where += ' AND r.product_id = ?'
    params.push(productId)
  }
  if (rating !== null) {
    where += ' AND r.rating = ?'
    params.push(rating)
  }
  const reviews = await findAll(
    'SELECT r.*, p.product_name, u.user_name, u.email FROM reviews r LEFT JOIN products p ON p.product_id = r.product_id LEFT JOIN users u ON u.user_id = r.user_id' +
      where +
      ' ORDER BY r.create_at DESC, r.review_id DESC LIMIT ? OFFSET ?',
    [...params, size, page * size],
  )
  const count = await findOne('SELECT COUNT(*) AS total FROM reviews r' + where, params)
  return toPage(reviews.map(toDTO), page, size, count?.total)
}

export async function deleteAnyReview(id: number): Promise<void> {
  const result = await execute('DELETE FROM reviews WHERE review_id = ?', [id])
  if (result.affectedRows === 0) {
    throw new AppException('REVIEW_NOT_FOUND')
  }
}

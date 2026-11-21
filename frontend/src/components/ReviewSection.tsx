import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { addReview, getReviews } from '../api/social'
import Alert from './Alert'
import Button from './Button'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { Review } from '../types/product'
import { getErrorText } from '../utils/errors'

// Danh sách đánh giá và form viết đánh giá của một sản phẩm
export default function ReviewSection({ productId }: { productId: number }) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [reviews, setReviews] = useState<Review[]>([])
  const [rating, setRating] = useState<number>(5)
  const [comment, setComment] = useState<string>('')
  const [error, setError] = useState<string>('')

  async function loadReviews() {
    try {
      const data = await getReviews(productId)
      setReviews(data)
    } catch (err) {
      setReviews([])
    }
  }

  useEffect(() => {
    loadReviews()
  }, [productId])

  // Gửi đánh giá rồi tải lại danh sách
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    try {
      await addReview(productId, rating, comment)
      setComment('')
      showToast('success', 'Cảm ơn bạn đã đánh giá')
      await loadReviews()
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  return (
    <section className="mt-10">
      <h2 className="mb-4 text-xl font-bold text-heading">Đánh giá ({reviews.length})</h2>

      {reviews.length === 0 && <p className="text-sm text-muted">Chưa có đánh giá nào.</p>}
      <ul className="space-y-3">
        {reviews.map((review) => (
          <li key={review.id} className="rounded-lg border border-line bg-card p-3">
            <p className="text-sm font-semibold">
              {review.userName} <span className="font-mono text-warning">{review.rating}/5 sao</span>
            </p>
            <p className="text-sm text-muted">{review.comment}</p>
          </li>
        ))}
      </ul>

      {user !== null ? (
        <form onSubmit={handleSubmit} className="mt-6 max-w-lg space-y-3">
          <h3 className="font-bold text-heading">Viết đánh giá</h3>
          {error !== '' && <Alert type="error" text={error} />}
          <label className="block text-sm">
            Số sao
            <select value={rating} onChange={(event) => setRating(Number(event.target.value))} className="input-field mt-1">
              <option value={5}>5 sao</option>
              <option value={4}>4 sao</option>
              <option value={3}>3 sao</option>
              <option value={2}>2 sao</option>
              <option value={1}>1 sao</option>
            </select>
          </label>
          <label className="block text-sm">
            Nhận xét
            <textarea
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              rows={3}
              className="input-field mt-1"
            />
          </label>
          <Button type="submit">Gửi đánh giá</Button>
        </form>
      ) : (
        <p className="mt-4 text-sm text-muted">Đăng nhập để viết đánh giá.</p>
      )}
    </section>
  )
}

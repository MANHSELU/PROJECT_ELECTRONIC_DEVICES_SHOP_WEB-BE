import { Link } from 'react-router-dom'
import type { LatestReview } from '../../types/home'
import ReviewStars from './ReviewStars'

function formatReviewDate(value: string): string {
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return ''
  }
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return day + '/' + month + '/' + date.getFullYear()
}

export default function ReviewCard({ review }: { review: LatestReview }) {
  let comment = review.comment
  if (comment === null || comment.trim() === '') {
    comment = 'Khách hàng chưa để lại nhận xét.'
  }

  return (
    <article className="notch flex h-full flex-col gap-3 border border-line bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <ReviewStars rating={review.rating} />
        <span className="font-mono text-xs text-muted">{formatReviewDate(review.createdAt)}</span>
      </div>
      <blockquote className="flex-1 text-sm text-ink">
        <p className="line-clamp-4">“{comment}”</p>
      </blockquote>
      <div className="border-t border-line pt-3">
        <p className="font-display font-semibold text-heading">{review.userName}</p>
        <Link
          to={'/products/' + review.productId}
          className="line-clamp-1 text-sm text-accent hover:text-accent-hover"
        >
          {review.productName}
        </Link>
      </div>
    </article>
  )
}

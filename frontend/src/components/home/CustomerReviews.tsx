import { useEffect, useState } from 'react'
import { getLatestReviews } from '../../api/home'
import type { LatestReview } from '../../types/home'
import Reveal from '../Reveal'
import SectionTitle from '../SectionTitle'
import ReviewCard from './ReviewCard'

const REVIEW_LIMIT = 6

export default function CustomerReviews() {
  const [reviews, setReviews] = useState<LatestReview[]>([])

  useEffect(() => {
    getLatestReviews(REVIEW_LIMIT)
      .then((list) => {
        if (Array.isArray(list)) {
          setReviews(list)
        }
      })
      .catch(() => setReviews([]))
  }, [])

  if (reviews.length === 0) {
    return null
  }

  return (
    <section>
      <SectionTitle title="Khách hàng nói gì" subtitle="Đánh giá thật từ những người đã mua linh kiện tại NeonRig" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((review, index) => (
          <Reveal key={review.reviewId} delay={(index % 3) * 80}>
            <ReviewCard review={review} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}

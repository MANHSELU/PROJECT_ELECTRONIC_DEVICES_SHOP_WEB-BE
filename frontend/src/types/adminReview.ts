// Khớp GET /api/admin/reviews
export interface AdminReview {
  reviewId: number
  productId: number
  productName: string
  userName: string
  userEmail: string
  rating: number
  comment: string | null
  createdAt: string
}

export interface AdminReviewPage {
  items: AdminReview[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

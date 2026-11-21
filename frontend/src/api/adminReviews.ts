import { request } from './client'
import type { AdminReviewPage } from '../types/adminReview'

// Danh sách đánh giá cho admin (lọc theo sản phẩm, số sao)
export function getAdminReviews(productId: string, rating: string, page: number, size: number): Promise<AdminReviewPage> {
  let url = '/api/admin/reviews?page=' + page + '&size=' + size
  if (productId !== '') {
    url = url + '&productId=' + productId
  }
  if (rating !== '') {
    url = url + '&rating=' + rating
  }
  return request<AdminReviewPage>('GET', url)
}

export function deleteAdminReview(id: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/admin/reviews/' + id)
}

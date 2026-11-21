import { request } from './client'
import type { ProductSummary, Review } from '../types/product'

export function getReviews(productId: number): Promise<Review[]> {
  return request<Review[]>('GET', '/api/products/' + productId + '/reviews')
}

export function addReview(productId: number, rating: number, comment: string): Promise<unknown> {
  return request<unknown>('POST', '/api/products/' + productId + '/reviews', { rating: rating, comment: comment })
}

// Bật/tắt yêu thích, backend trả { favourite: true | false }
export function toggleFavourite(productId: number): Promise<{ favourite: boolean }> {
  return request<{ favourite: boolean }>('POST', '/api/favourites/' + productId)
}

export function getFavourites(): Promise<ProductSummary[]> {
  return request<ProductSummary[]>('GET', '/api/favourites')
}

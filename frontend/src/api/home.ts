import { request } from './client'
import type { ActiveVoucher, LatestReview } from '../types/home'

export function getActiveVouchers(): Promise<ActiveVoucher[]> {
  return request<ActiveVoucher[]>('GET', '/api/vouchers/active')
}

export function getLatestReviews(limit: number): Promise<LatestReview[]> {
  return request<LatestReview[]>('GET', '/api/reviews/latest?limit=' + limit)
}

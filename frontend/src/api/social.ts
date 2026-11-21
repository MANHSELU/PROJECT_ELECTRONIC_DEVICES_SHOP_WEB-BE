import { request } from './client'
import type { ProductSummary, Review } from '../types/product'

// Backend trả { items: [{ reviewId, ... }], averageRating, reviewCount, ... }
interface ReviewItemResponse {
  reviewId: number
  rating: number
  comment: string
  userName: string
  createdAt: string
}

interface ReviewPageResponse {
  items: ReviewItemResponse[]
}

// Đổi dữ liệu backend sang kiểu Review mà các trang đang dùng (reviewId -> id)
export async function getReviews(productId: number): Promise<Review[]> {
  const data = await request<ReviewPageResponse>('GET', '/api/products/' + productId + '/reviews')
  const result: Review[] = []
  for (const item of data.items) {
    result.push({
      id: item.reviewId,
      rating: item.rating,
      comment: item.comment,
      userName: item.userName,
      createdAt: item.createdAt,
    })
  }
  return result
}

export function addReview(productId: number, rating: number, comment: string): Promise<unknown> {
  return request<unknown>('POST', '/api/products/' + productId + '/reviews', { rating: rating, comment: comment })
}

// Bật/tắt yêu thích, backend trả { favourite: true | false }
export function toggleFavourite(productId: number): Promise<{ favourite: boolean }> {
  return request<{ favourite: boolean }>('POST', '/api/favourites/' + productId)
}

// Backend trả danh sách { productId, sku, name, price, thumbnail, stockStatus }
interface FavouriteResponse {
  productId: number
  sku: string
  name: string
  price: number
  thumbnail: string | null
  stockStatus: ProductSummary['stockStatus']
}

// Đổi sang ProductSummary (productId -> id), các trường backend không trả thì để trống
export async function getFavourites(): Promise<ProductSummary[]> {
  const data = await request<FavouriteResponse[]>('GET', '/api/favourites')
  const result: ProductSummary[] = []
  for (const item of data) {
    result.push({
      id: item.productId,
      sku: item.sku,
      name: item.name,
      partNumber: '',
      manufacturer: null,
      price: item.price,
      stockStatus: item.stockStatus,
      thumbnail: item.thumbnail,
      category: null,
    })
  }
  return result
}

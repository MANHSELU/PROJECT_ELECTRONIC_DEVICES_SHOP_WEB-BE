import { request } from './client'
import type { CategoryFilters, CategoryNode, ProductDetail, ProductPage, ProductSummary } from '../types/product'

export function getCategories(): Promise<CategoryNode[]> {
  return request<CategoryNode[]>('GET', '/api/categories')
}

// query là chuỗi đã dựng sẵn, ví dụ "keyword=esp&page=0"
export function getProducts(query: string): Promise<ProductPage> {
  return request<ProductPage>('GET', '/api/products?' + query)
}

export function getTopProducts(): Promise<ProductSummary[]> {
  return request<ProductSummary[]>('GET', '/api/products/top')
}

export function getProductDetail(id: number): Promise<ProductDetail> {
  return request<ProductDetail>('GET', '/api/products/' + id)
}

export function getCategoryFilters(categoryId: number): Promise<CategoryFilters> {
  return request<CategoryFilters>('GET', '/api/categories/' + categoryId + '/filters')
}

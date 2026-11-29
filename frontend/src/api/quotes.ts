import { request } from './client'
import type { PublicQuote, Quote, QuotePage, QuoteRequest } from '../types/quote'

export function getQuotes(status: string, keyword: string, page: number, size: number): Promise<QuotePage> {
  let url = '/api/admin/quotes?page=' + page + '&size=' + size
  if (status !== '') {
    url = url + '&status=' + status
  }
  if (keyword.trim() !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword.trim())
  }
  return request<QuotePage>('GET', url)
}

export function getQuote(id: number): Promise<Quote> {
  return request<Quote>('GET', '/api/admin/quotes/' + id)
}

export function createQuote(data: QuoteRequest): Promise<Quote> {
  return request<Quote>('POST', '/api/admin/quotes', data)
}

export function updateQuote(id: number, data: QuoteRequest): Promise<Quote> {
  return request<Quote>('PATCH', '/api/admin/quotes/' + id, data)
}

export function sendQuote(id: number): Promise<Quote> {
  return request<Quote>('POST', '/api/admin/quotes/' + id + '/send')
}

export function cancelQuote(id: number): Promise<Quote> {
  return request<Quote>('POST', '/api/admin/quotes/' + id + '/cancel')
}

export function getPublicQuote(token: string): Promise<PublicQuote> {
  return request<PublicQuote>('GET', '/api/quotes/view/' + encodeURIComponent(token))
}

export function getQuoteStatusLabel(status: string): string {
  if (status === 'DRAFT') {
    return 'Nháp'
  }
  if (status === 'SENT') {
    return 'Đã gửi'
  }
  if (status === 'ORDERED') {
    return 'Đã lên đơn'
  }
  if (status === 'EXPIRED') {
    return 'Hết hạn'
  }
  if (status === 'CANCELLED') {
    return 'Đã hủy'
  }
  return status
}

export function getQuoteStatusClass(status: string): string {
  if (status === 'SENT') {
    return 'border-info text-info'
  }
  if (status === 'ORDERED') {
    return 'border-success text-success'
  }
  if (status === 'EXPIRED') {
    return 'border-warning text-warning'
  }
  if (status === 'CANCELLED') {
    return 'border-danger text-danger'
  }
  return 'border-line-strong text-muted'
}

export function getAvailabilityLabel(availability: string): string {
  if (availability === 'IN_STOCK') {
    return 'Có sẵn'
  }
  if (availability === 'NEED_ORDER') {
    return 'Cần đặt hàng'
  }
  if (availability === 'CUSTOM') {
    return 'Ngoài danh mục'
  }
  return availability
}

export function getAvailabilityClass(availability: string): string {
  if (availability === 'IN_STOCK') {
    return 'border-success text-success'
  }
  if (availability === 'NEED_ORDER') {
    return 'border-warning text-warning'
  }
  return 'border-line-strong text-muted'
}

export function getShareLink(shareToken: string): string {
  return window.location.origin + '/bao-gia/' + shareToken
}

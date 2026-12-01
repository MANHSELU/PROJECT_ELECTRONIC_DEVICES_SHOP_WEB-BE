import { request } from './client'
import type {
  CustomerFollowUp,
  CustomerNote,
  CustomerNoteRequest,
  CustomerProfileDetail,
  CustomerProfilePage,
  CustomerSort,
} from '../types/customer'

export function getCustomerProfiles(keyword: string, sort: CustomerSort, page: number, size: number): Promise<CustomerProfilePage> {
  let url = '/api/admin/customer-profiles?sort=' + sort + '&page=' + page + '&size=' + size
  if (keyword.trim() !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword.trim())
  }
  return request<CustomerProfilePage>('GET', url)
}

export function getCustomerProfile(key: string): Promise<CustomerProfileDetail> {
  return request<CustomerProfileDetail>('GET', '/api/admin/customer-profiles/' + encodeURIComponent(key))
}

export function addCustomerNote(key: string, data: CustomerNoteRequest): Promise<CustomerNote> {
  return request<CustomerNote>('POST', '/api/admin/customer-profiles/' + encodeURIComponent(key) + '/notes', data)
}

export function updateCustomerNote(id: number, done: boolean): Promise<CustomerNote> {
  return request<CustomerNote>('PATCH', '/api/admin/customer-notes/' + id, { done: done })
}

export function getCustomerFollowUps(): Promise<CustomerFollowUp[]> {
  return request<CustomerFollowUp[]>('GET', '/api/admin/customer-follow-ups')
}

import { request } from './client'
import type {
  CustomerWarranty,
  WarrantyLookupLine,
  WarrantyPage,
  WarrantyRequest,
  WarrantyStatusRequest,
  WarrantyTicket,
} from '../types/warranty'

export function lookupSoldLines(keyword: string): Promise<WarrantyLookupLine[]> {
  return request<WarrantyLookupLine[]>('GET', '/api/admin/warranties/lookup?keyword=' + encodeURIComponent(keyword.trim()))
}

export function getWarranties(status: string, keyword: string, page: number, size: number): Promise<WarrantyPage> {
  let url = '/api/admin/warranties?page=' + page + '&size=' + size
  if (status !== '') {
    url = url + '&status=' + status
  }
  if (keyword.trim() !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword.trim())
  }
  return request<WarrantyPage>('GET', url)
}

export function getWarranty(id: number): Promise<WarrantyTicket> {
  return request<WarrantyTicket>('GET', '/api/admin/warranties/' + id)
}

export function createWarranty(data: WarrantyRequest): Promise<WarrantyTicket> {
  return request<WarrantyTicket>('POST', '/api/admin/warranties', data)
}

export function changeWarrantyStatus(id: number, data: WarrantyStatusRequest): Promise<WarrantyTicket> {
  return request<WarrantyTicket>('POST', '/api/admin/warranties/' + id + '/status', data)
}

export function getOrderWarranties(orderId: number): Promise<CustomerWarranty[]> {
  return request<CustomerWarranty[]>('GET', '/api/orders/' + orderId + '/warranties')
}

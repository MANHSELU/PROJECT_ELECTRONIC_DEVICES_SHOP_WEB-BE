import { request } from './client'
import type { OrderDetail } from '../types/admin'
import type { CounterOrderRequest, CustomerLookup, UpdateCounterOrderRequest } from '../types/counterOrder'

export function createCounterOrder(data: CounterOrderRequest): Promise<OrderDetail> {
  return request<OrderDetail>('POST', '/api/admin/orders', data)
}

export function updateCounterOrder(id: number, data: UpdateCounterOrderRequest): Promise<OrderDetail> {
  return request<OrderDetail>('PATCH', '/api/admin/orders/' + id, data)
}

export function searchCustomers(keyword: string): Promise<CustomerLookup[]> {
  let url = '/api/admin/customers'
  if (keyword.trim() !== '') {
    url = url + '?keyword=' + encodeURIComponent(keyword.trim())
  }
  return request<CustomerLookup[]>('GET', url)
}

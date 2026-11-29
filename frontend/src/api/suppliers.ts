import { request } from './client'
import type { Supplier, SupplierRequest } from '../types/supplier'

export function getSuppliers(keyword: string, activeOnly: boolean): Promise<Supplier[]> {
  let url = '/api/admin/suppliers?activeOnly=' + activeOnly
  if (keyword.trim() !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword.trim())
  }
  return request<Supplier[]>('GET', url)
}

export function createSupplier(data: SupplierRequest): Promise<Supplier> {
  return request<Supplier>('POST', '/api/admin/suppliers', data)
}

export function updateSupplier(id: number, data: SupplierRequest): Promise<Supplier> {
  return request<Supplier>('PATCH', '/api/admin/suppliers/' + id, data)
}

export function setSupplierActive(id: number, isActive: boolean): Promise<Supplier> {
  return request<Supplier>('PATCH', '/api/admin/suppliers/' + id, { isActive: isActive })
}

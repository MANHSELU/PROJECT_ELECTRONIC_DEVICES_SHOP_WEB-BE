import { request } from './client'
import type { Address, AddressRequest } from '../types/extras'

export function getAddresses(): Promise<Address[]> {
  return request<Address[]>('GET', '/api/addresses')
}

export function createAddress(data: AddressRequest): Promise<Address> {
  return request<Address>('POST', '/api/addresses', data)
}

export function updateAddress(id: number, data: AddressRequest): Promise<Address> {
  return request<Address>('PATCH', '/api/addresses/' + id, data)
}

export function deleteAddress(id: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/addresses/' + id)
}

export function setDefaultAddress(id: number): Promise<unknown> {
  return request<unknown>('PATCH', '/api/addresses/' + id + '/default')
}

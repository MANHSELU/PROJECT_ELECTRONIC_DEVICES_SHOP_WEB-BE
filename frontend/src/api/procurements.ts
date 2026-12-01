import { request } from './client'
import type { Procurement, ProcurementPage, ProcurementUpdateRequest } from '../types/procurement'

export function getProcurements(status: string, supplierId: string, page: number, size: number): Promise<ProcurementPage> {
  let url = '/api/admin/procurements?page=' + page + '&size=' + size
  if (status !== '') {
    url = url + '&status=' + status
  }
  if (supplierId !== '') {
    url = url + '&supplierId=' + supplierId
  }
  return request<ProcurementPage>('GET', url)
}

export function updateProcurement(id: number, data: ProcurementUpdateRequest): Promise<Procurement> {
  return request<Procurement>('PATCH', '/api/admin/procurements/' + id, data)
}

export function markProcurementArrived(id: number): Promise<Procurement> {
  return request<Procurement>('POST', '/api/admin/procurements/' + id + '/arrive')
}

export function getProcurementStatusLabel(status: string): string {
  if (status === 'NEED_ORDER') {
    return 'Cần đặt'
  }
  if (status === 'ASKED') {
    return 'Đã hỏi NCC'
  }
  if (status === 'ORDERED') {
    return 'Đã đặt'
  }
  if (status === 'ARRIVED') {
    return 'Đã về'
  }
  if (status === 'CANCELLED') {
    return 'Đã hủy'
  }
  return status
}

export function getProcurementStatusClass(status: string): string {
  if (status === 'NEED_ORDER') {
    return 'border-warning text-warning'
  }
  if (status === 'ASKED' || status === 'ORDERED') {
    return 'border-info text-info'
  }
  if (status === 'ARRIVED') {
    return 'border-success text-success'
  }
  if (status === 'CANCELLED') {
    return 'border-danger text-danger'
  }
  return 'border-line-strong text-muted'
}

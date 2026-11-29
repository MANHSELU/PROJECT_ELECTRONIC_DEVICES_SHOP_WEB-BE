import { request } from './client'
import type { StockReceipt, StockReceiptPage, StockReceiptRequest } from '../types/receipt'

export function getReceipts(
  status: string,
  supplierId: string,
  fromDate: string,
  toDate: string,
  page: number,
  size: number,
): Promise<StockReceiptPage> {
  let url = '/api/admin/stock-receipts?page=' + page + '&size=' + size
  if (status !== '') {
    url = url + '&status=' + status
  }
  if (supplierId !== '') {
    url = url + '&supplierId=' + supplierId
  }
  if (fromDate !== '') {
    url = url + '&fromDate=' + fromDate
  }
  if (toDate !== '') {
    url = url + '&toDate=' + toDate
  }
  return request<StockReceiptPage>('GET', url)
}

export function getReceipt(id: number): Promise<StockReceipt> {
  return request<StockReceipt>('GET', '/api/admin/stock-receipts/' + id)
}

export function createReceipt(data: StockReceiptRequest): Promise<StockReceipt> {
  return request<StockReceipt>('POST', '/api/admin/stock-receipts', data)
}

export function updateReceipt(id: number, data: StockReceiptRequest): Promise<StockReceipt> {
  return request<StockReceipt>('PATCH', '/api/admin/stock-receipts/' + id, data)
}

export function completeReceipt(id: number): Promise<StockReceipt> {
  return request<StockReceipt>('POST', '/api/admin/stock-receipts/' + id + '/complete')
}

export function cancelReceipt(id: number): Promise<StockReceipt> {
  return request<StockReceipt>('POST', '/api/admin/stock-receipts/' + id + '/cancel')
}

export function getReceiptStatusLabel(status: string): string {
  if (status === 'DRAFT') {
    return 'Nháp'
  }
  if (status === 'COMPLETED') {
    return 'Đã hoàn tất'
  }
  if (status === 'CANCELLED') {
    return 'Đã hủy'
  }
  return status
}

export function getReceiptStatusClass(status: string): string {
  if (status === 'DRAFT') {
    return 'border-warning text-warning'
  }
  if (status === 'COMPLETED') {
    return 'border-success text-success'
  }
  if (status === 'CANCELLED') {
    return 'border-danger text-danger'
  }
  return 'border-line-strong text-muted'
}

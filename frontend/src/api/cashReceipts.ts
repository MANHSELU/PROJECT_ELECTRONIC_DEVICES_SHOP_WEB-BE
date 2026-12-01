import { request } from './client'
import type { OrderDetail } from '../types/admin'
import type {
  CashShift,
  CashShiftPage,
  PaymentReceipt,
  PaymentReceiptPage,
  ReceiptFilter,
  ReceiptMethod,
  ReceiptRequest,
} from '../types/cash'

function addParam(params: URLSearchParams, name: string, value: string) {
  if (value.trim() !== '') {
    params.set(name, value.trim())
  }
}

export function getCurrentShift(): Promise<CashShift | null> {
  return request<CashShift | null>('GET', '/api/admin/shifts/current')
}

export function openShift(openingCash: number): Promise<CashShift> {
  return request<CashShift>('POST', '/api/admin/shifts/open', { openingCash: openingCash })
}

export function closeCurrentShift(countedCash: number, note: string): Promise<CashShift> {
  return request<CashShift>('POST', '/api/admin/shifts/current/close', { countedCash: countedCash, note: note })
}

export function getShifts(staffId: string, from: string, to: string, page: number, size: number): Promise<CashShiftPage> {
  const params = new URLSearchParams()
  addParam(params, 'staffId', staffId)
  addParam(params, 'from', from)
  addParam(params, 'to', to)
  params.set('page', String(page))
  params.set('size', String(size))
  return request<CashShiftPage>('GET', '/api/admin/shifts?' + params.toString())
}

export function getShift(id: number): Promise<CashShift> {
  return request<CashShift>('GET', '/api/admin/shifts/' + id)
}

export function getOrderReceipts(orderId: number): Promise<PaymentReceipt[]> {
  return request<PaymentReceipt[]>('GET', '/api/admin/orders/' + orderId + '/receipts')
}

export function createOrderReceipt(orderId: number, data: ReceiptRequest): Promise<PaymentReceipt> {
  return request<PaymentReceipt>('POST', '/api/admin/orders/' + orderId + '/receipts', data)
}

export function markOrderPaid(orderId: number, method: ReceiptMethod, note: string): Promise<OrderDetail> {
  return request<OrderDetail>('PATCH', '/api/admin/orders/' + orderId + '/payment', {
    paymentStatus: 'PAID',
    method: method,
    note: note,
  })
}

export function getReceipts(filter: ReceiptFilter, page: number, size: number): Promise<PaymentReceiptPage> {
  const params = new URLSearchParams()
  addParam(params, 'from', filter.from)
  addParam(params, 'to', filter.to)
  addParam(params, 'method', filter.method)
  addParam(params, 'type', filter.type)
  addParam(params, 'staffId', filter.staffId)
  addParam(params, 'keyword', filter.keyword)
  params.set('page', String(page))
  params.set('size', String(size))
  return request<PaymentReceiptPage>('GET', '/api/admin/receipts?' + params.toString())
}

export function getReceipt(id: number): Promise<PaymentReceipt> {
  return request<PaymentReceipt>('GET', '/api/admin/receipts/' + id)
}

export function cancelReceipt(id: number, reason: string): Promise<PaymentReceipt> {
  return request<PaymentReceipt>('POST', '/api/admin/receipts/' + id + '/cancel', { reason: reason })
}

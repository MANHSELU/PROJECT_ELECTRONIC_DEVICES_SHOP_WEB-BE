import { request } from './client'
import type { Voucher, VoucherPage, VoucherRequest, VoucherValidateResult } from '../types/extras'

// Khách: kiểm tra mã giảm giá theo tạm tính
export function validateVoucher(code: string, subtotal: number): Promise<VoucherValidateResult> {
  return request<VoucherValidateResult>('POST', '/api/vouchers/validate', { code: code, subtotal: subtotal })
}

// Admin
export function getAdminVouchers(page: number, size: number): Promise<VoucherPage> {
  return request<VoucherPage>('GET', '/api/admin/vouchers?page=' + page + '&size=' + size)
}

export function createVoucher(data: VoucherRequest): Promise<Voucher> {
  return request<Voucher>('POST', '/api/admin/vouchers', data)
}

export function updateVoucher(id: number, data: VoucherRequest): Promise<Voucher> {
  return request<Voucher>('PATCH', '/api/admin/vouchers/' + id, data)
}

// Xóa = đặt isActive=false
export function deactivateVoucher(id: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/admin/vouchers/' + id)
}

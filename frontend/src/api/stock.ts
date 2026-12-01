import { request } from './client'
import type { StockAdjustRequest, StockMovement, StockMovementPage } from '../types/stock'

export function adjustStock(productId: number, data: StockAdjustRequest): Promise<StockMovement> {
  return request<StockMovement>('POST', '/api/admin/products/' + productId + '/stock-adjust', data)
}

export function getStockMovements(productId: number, page: number, size: number): Promise<StockMovementPage> {
  return request<StockMovementPage>('GET', '/api/admin/products/' + productId + '/stock-movements?page=' + page + '&size=' + size)
}

export function getMovementTypeLabel(type: string): string {
  if (type === 'RECEIPT') {
    return 'Nhập kho'
  }
  if (type === 'SALE') {
    return 'Bán hàng'
  }
  if (type === 'ORDER_CANCEL_RETURN') {
    return 'Hoàn kho do hủy đơn'
  }
  if (type === 'DEFECT') {
    return 'Hàng lỗi'
  }
  if (type === 'ADJUSTMENT') {
    return 'Điều chỉnh'
  }
  if (type === 'RECEIPT_CANCEL') {
    return 'Hủy phiếu nhập'
  }
  if (type === 'WARRANTY_REPLACE') {
    return 'Đổi hàng bảo hành'
  }
  return type
}

export function getRefLabel(refType: string | null, refId: number | null): string {
  if (refType === null || refId === null) {
    return ''
  }
  if (refType === 'ORDER') {
    return 'Đơn #' + refId
  }
  if (refType === 'RECEIPT') {
    return 'Phiếu nhập #' + refId
  }
  if (refType === 'WARRANTY') {
    return 'Phiếu bảo hành #' + refId
  }
  if (refType === 'PRODUCT') {
    return ''
  }
  return refType + ' #' + refId
}

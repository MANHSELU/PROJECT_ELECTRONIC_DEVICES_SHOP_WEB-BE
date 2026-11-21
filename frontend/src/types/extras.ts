// Sổ địa chỉ
export interface Address {
  id: number
  receiverName: string
  phone: string
  addressLine: string
  isDefault: boolean
}

export interface AddressRequest {
  receiverName: string
  phone: string
  addressLine: string
  isDefault?: boolean
}

// Mã giảm giá
export type VoucherType = 'PERCENT' | 'FIXED'

export interface Voucher {
  id: number
  code: string
  type: VoucherType
  value: number
  minOrderAmount: number
  maxDiscount: number | null
  startAt: string
  endAt: string
  usageLimit: number | null
  usedCount: number
  isActive: boolean
}

export interface VoucherRequest {
  code: string
  type: VoucherType
  value: number
  minOrderAmount: number
  maxDiscount: number | null
  startAt: string
  endAt: string
  usageLimit: number | null
  isActive: boolean
}

export interface VoucherPage {
  items: Voucher[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface VoucherValidateResult {
  valid: boolean
  discountAmount: number
  message: string
}

// Cài đặt cửa hàng
export interface PublicSettings {
  shippingFee: number
  freeShipThreshold: number
  lowStockThreshold: number
}

export interface BankSettings {
  name: string
  account: string
  owner: string
}

export interface AdminSettings {
  shippingFee: number
  freeShipThreshold: number
  lowStockThreshold: number
  bank: BankSettings
}

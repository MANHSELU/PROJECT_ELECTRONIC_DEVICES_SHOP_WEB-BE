export interface Supplier {
  id: number
  name: string
  phone: string | null
  zalo: string | null
  note: string | null
  isActive: boolean
  createdAt: string
}

export interface SupplierRequest {
  name: string
  phone: string
  zalo: string
  note: string
  isActive: boolean
}

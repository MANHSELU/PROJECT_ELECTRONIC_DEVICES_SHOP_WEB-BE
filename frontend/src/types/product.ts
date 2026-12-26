// Trạng thái tồn kho dùng cho StockBadge
export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'

export interface CategoryRef {
  id: number
  name: string
}

// Một sản phẩm trong danh sách (khớp GET /api/products)
export interface ProductSummary {
  id: number
  sku: string
  name: string
  partNumber: string
  manufacturer: string | null
  price: number
  stockStatus: StockStatus
  thumbnail: string | null
  category: CategoryRef | null
}

export interface ProductPage {
  content: ProductSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface ProductImage {
  id: number
  url: string
}

export interface ProductAttribute {
  name: string
  value: string
  unit: string | null
}

// Một bậc giá theo số lượng
export interface PriceTier {
  minQty: number
  unitPrice: number
}

// Chi tiết sản phẩm (khớp GET /api/products/{id})
export interface ProductDetail {
  id: number
  sku: string
  name: string
  partNumber: string
  manufacturer: string | null
  packageType: string | null
  datasheetUrl: string | null
  description: string | null
  price: number
  quantity: number
  stockStatus: StockStatus
  minOrderQty: number
  warrantyMonths: number | null
  priceTiers: PriceTier[]
  images: ProductImage[]
  attributes: ProductAttribute[]
  category: CategoryRef | null
  breadcrumb: CategoryRef[]
}

// Cây danh mục (GET /api/categories)
export interface CategoryNode {
  id: number
  name: string
  slug: string
  children: CategoryNode[]
}

export interface FilterValue {
  value: string
  count: number
}

export interface FilterAttribute {
  name: string
  values: FilterValue[]
}

// Bộ lọc thông số (GET /api/categories/{id}/filters)
export interface CategoryFilters {
  manufacturers: FilterValue[]
  priceRange: { min: number; max: number } | null
  attributes: FilterAttribute[]
}

export interface Review {
  id: number
  rating: number
  comment: string
  userName: string
  createdAt: string
}

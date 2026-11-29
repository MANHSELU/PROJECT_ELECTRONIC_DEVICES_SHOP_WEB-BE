// Kiểu dữ liệu cho khu vực quản trị (khớp contract backend)

export interface RevenueByDay {
  date: string
  revenue: number
  orderCount: number
}

export interface DashboardTotals {
  totalRevenue: number
  totalOrders: number
  totalCustomers: number
  newCustomersInRange: number
}

export interface TopProduct {
  productId: number
  name: string
  sku: string
  soldQuantity: number
  revenue: number
}

export interface LowStockProduct {
  productId: number
  name: string
  sku: string
  quantity: number
}

export interface Dashboard {
  revenueByDay: RevenueByDay[]
  ordersByStatus: Record<string, number>
  totals: DashboardTotals
  topProducts: TopProduct[]
  lowStockProducts: LowStockProduct[]
}

export interface CategoryNode {
  id: number
  name: string
  slug: string
  children: CategoryNode[]
}

export interface CategoryRequest {
  name?: string
  parentId?: number | null
  sortOrder?: number
  moveToRoot?: boolean
}

export interface PriceTierInput {
  minQty: number
  unitPrice: number
}

export interface AttributeInput {
  name: string
  value: string
  unit: string
}

// Phần "data" (JSON) khi tạo / sửa sản phẩm
export interface ProductData {
  name: string
  sku?: string
  partNumber: string
  manufacturer: string
  packageType: string
  datasheetUrl: string
  description: string
  price?: number
  quantity?: number
  categoryId?: number
  minOrderQty: number
  isActive?: boolean
  priceTiers?: PriceTierInput[]
  attributes: AttributeInput[]
}

export interface ProductImage {
  id: number
  url: string
}

// Một dòng trong danh sách sản phẩm admin
export interface AdminProductItem {
  id: number
  sku: string
  name: string
  manufacturer: string | null
  price: number
  quantity: number
  isActive: boolean
  thumbnail: string | null
  category: { id: number; name: string } | null
}

// Chi tiết sản phẩm (giống GET /api/products/{id})
export interface AdminProductDetail {
  id: number
  sku: string
  name: string
  partNumber: string | null
  manufacturer: string | null
  packageType: string | null
  datasheetUrl: string | null
  description: string | null
  price: number
  quantity: number
  minOrderQty: number | null
  isActive: boolean
  priceTiers: PriceTierInput[]
  images: ProductImage[]
  attributes: { name: string; value: string; unit: string | null }[]
  category: { id: number; name: string } | null
}

export interface AdminProductPage {
  content: AdminProductItem[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type OrderStatus = 'PENDING' | 'WAITING_STOCK' | 'WAITING_ASSEMBLY' | 'ASSEMBLING' | 'READY' | 'SHIPPING' | 'DELIVERED' | 'CANCELLED'
export type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'REFUNDED'

export interface OrderSummary {
  orderId: number
  orderCode: string
  status: OrderStatus
  paymentMethod: string
  paymentStatus: PaymentStatus
  receiverName: string
  receiverPhone: string
  totalPrice: number
  createdAt: string
}

export interface OrderPage {
  items: OrderSummary[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export interface OrderItem {
  productId: number
  productName: string
  quantity: number
  price: number
  lineTotal: number
}

export interface OrderHistory {
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  changedBy: string | null
  note: string | null
  changedAt: string
}

export interface OrderDetail {
  orderId: number
  orderCode: string
  status: OrderStatus
  paymentMethod: string
  paymentStatus: PaymentStatus
  receiverName: string
  receiverPhone: string
  shippingAddress: string
  shippingFee: number
  totalPrice: number
  trackingCode: string | null
  shippingUnit: string | null
  createdAt: string
  items: OrderItem[]
  history: OrderHistory[]
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus
  trackingCode: string
  shippingUnit: string
  note: string
}

// Người dùng: tên trường theo AdminUserDTO (snake_case) + orderCount
export interface AdminUser {
  user_id: number
  user_name: string
  email: string
  role: string
  status: string
  phone: string | null
  address: string | null
  orderCount: number
}

export interface AdminUserPage {
  items: AdminUser[]
  page: number
  size: number
  totalElements: number
  totalPages: number
}

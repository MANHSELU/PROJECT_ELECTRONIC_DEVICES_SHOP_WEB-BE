import { ApiError, request } from './client'
import type {
  AdminProductDetail,
  AdminProductPage,
  AdminUserPage,
  CategoryNode,
  CategoryRequest,
  Dashboard,
  OrderDetail,
  OrderPage,
  PaymentStatus,
  ProductData,
  UpdateOrderStatusRequest,
} from '../types/admin'

// ===== Dashboard =====
export function getDashboard(days: number): Promise<Dashboard> {
  return request<Dashboard>('GET', '/api/admin/dashboard?days=' + days)
}

// ===== Danh mục =====
export function getCategoryTree(): Promise<CategoryNode[]> {
  return request<CategoryNode[]>('GET', '/api/categories')
}

export function createCategory(data: CategoryRequest): Promise<unknown> {
  return request<unknown>('POST', '/api/admin/categories', data)
}

export function updateCategory(id: number, data: CategoryRequest): Promise<unknown> {
  return request<unknown>('PATCH', '/api/admin/categories/' + id, data)
}

export function deleteCategory(id: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/admin/categories/' + id)
}

// ===== Sản phẩm =====
export function getAdminProducts(
  page: number,
  size: number,
  keyword: string,
  categoryId: string,
): Promise<AdminProductPage> {
  let url = '/api/admin/products?page=' + page + '&size=' + size
  if (keyword !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword)
  }
  if (categoryId !== '') {
    url = url + '&categoryId=' + categoryId
  }
  return request<AdminProductPage>('GET', url)
}

// Chi tiết để đổ vào form sửa (API admin trả cả sản phẩm đang ẩn)
export function getProductDetail(id: number): Promise<AdminProductDetail> {
  return request<AdminProductDetail>('GET', '/api/admin/products/' + id)
}

// Gửi multipart: phần "data" là JSON, phần "images" là các file
async function sendProductForm(method: string, url: string, data: ProductData, files: File[]): Promise<null> {
  const form = new FormData()
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }))
  for (let i = 0; i < files.length; i++) {
    form.append('images', files[i])
  }
  // Không tự đặt Content-Type để trình duyệt thêm boundary
  const response = await fetch(url, { method: method, credentials: 'include', body: form })
  if (!response.ok) {
    const text = await response.text()
    let message = 'Có lỗi xảy ra (mã ' + response.status + ')'
    try {
      const body = JSON.parse(text)
      if (body.message) {
        message = body.message
      }
    } catch (error) {
      if (text !== '') {
        message = text
      }
    }
    throw new ApiError(message, response.status)
  }
  return null
}

export function createProduct(data: ProductData, files: File[]): Promise<null> {
  return sendProductForm('POST', '/api/admin/products', data, files)
}

export function updateProduct(id: number, data: ProductData, files: File[]): Promise<null> {
  return sendProductForm('PATCH', '/api/admin/products/' + id, data, files)
}

// Hiện lại sản phẩm đang ẩn: PATCH với isActive = true trong phần data
export async function showProduct(id: number): Promise<null> {
  const form = new FormData()
  form.append('data', new Blob([JSON.stringify({ isActive: true })], { type: 'application/json' }))
  const response = await fetch('/api/admin/products/' + id, { method: 'PATCH', credentials: 'include', body: form })
  if (!response.ok) {
    throw new ApiError('Không hiện lại được sản phẩm (mã ' + response.status + ')', response.status)
  }
  return null
}

export function hideProduct(id: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/admin/products/' + id)
}

export function deleteProductImage(productId: number, imageId: number): Promise<unknown> {
  return request<unknown>('DELETE', '/api/admin/products/' + productId + '/images/' + imageId)
}

// ===== Đơn hàng =====
export function getAdminOrders(
  status: string,
  source: string,
  keyword: string,
  fromDate: string,
  toDate: string,
  page: number,
  size: number,
): Promise<OrderPage> {
  let url = '/api/admin/orders?page=' + page + '&size=' + size
  if (status === 'NEED_REFUND') {
    url = url + '&needRefund=true'
  } else if (status !== '') {
    url = url + '&status=' + status
  }
  if (source !== '') {
    url = url + '&source=' + source
  }
  if (keyword !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword)
  }
  if (fromDate !== '') {
    url = url + '&fromDate=' + fromDate
  }
  if (toDate !== '') {
    url = url + '&toDate=' + toDate
  }
  return request<OrderPage>('GET', url)
}

export function getAdminOrder(id: number): Promise<OrderDetail> {
  return request<OrderDetail>('GET', '/api/admin/orders/' + id)
}

export function updateOrderStatus(id: number, data: UpdateOrderStatusRequest): Promise<OrderDetail> {
  return request<OrderDetail>('PATCH', '/api/admin/orders/' + id + '/status', data)
}

export function updateOrderPayment(id: number, paymentStatus: PaymentStatus): Promise<OrderDetail> {
  return request<OrderDetail>('PATCH', '/api/admin/orders/' + id + '/payment', { paymentStatus: paymentStatus })
}

// ===== Người dùng =====
// Dạng dữ liệu backend trả về cho danh sách người dùng
interface AdminUserPageResponse {
  content: AdminUserPage['items']
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export async function getAdminUsers(keyword: string, status: string, page: number, size: number): Promise<AdminUserPage> {
  let url = '/api/admin/users?page=' + page + '&size=' + size
  if (keyword !== '') {
    url = url + '&keyword=' + encodeURIComponent(keyword)
  }
  if (status !== '') {
    url = url + '&status=' + status
  }
  // Backend trả { content, page, size, totalElements, totalPages }, trang dùng tên "items"
  const data = await request<AdminUserPageResponse>('GET', url)
  return {
    items: data.content,
    page: data.page,
    size: data.size,
    totalElements: data.totalElements,
    totalPages: data.totalPages,
  }
}

export function banUser(id: number): Promise<unknown> {
  return request<unknown>('PATCH', '/api/admin/users/' + id + '/ban')
}

export function unbanUser(id: number): Promise<unknown> {
  return request<unknown>('PATCH', '/api/admin/users/' + id + '/unban')
}

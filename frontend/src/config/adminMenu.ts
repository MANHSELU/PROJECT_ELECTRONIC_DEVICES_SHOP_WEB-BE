import type { AdminRole } from '../types/staff'
import { hasRole } from '../utils/roles'

export interface AdminMenuItem {
  to: string
  label: string
  roles: AdminRole[]
  ready: boolean
  end: boolean
}

export const ADMIN_MENU: AdminMenuItem[] = [
  { to: '/admin', label: 'Thống kê cửa hàng', roles: ['ADMIN'], ready: true, end: true },
  { to: '/admin/todo', label: 'Tổng quan', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/orders', label: 'Đơn hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/customers', label: 'Khách hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/receipts', label: 'Phiếu thu', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/shifts', label: 'Chốt ca', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/orders/new', label: 'Lên đơn tại quầy', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/quotes', label: 'Báo giá', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/pc-builder', label: 'Build PC', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/procurements', label: 'Đặt hàng nhà cung cấp', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/assembly', label: 'Lắp ráp máy', roles: ['ADMIN', 'SALE', 'TECHNICIAN'], ready: true, end: false },
  { to: '/admin/warranties', label: 'Bảo hành', roles: ['ADMIN', 'SALE', 'TECHNICIAN'], ready: true, end: false },
  { to: '/admin/products', label: 'Sản phẩm', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/stock-receipts', label: 'Nhập kho', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/suppliers', label: 'Nhà cung cấp', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/categories', label: 'Danh mục sản phẩm', roles: ['ADMIN'], ready: true, end: false },
  { to: '/admin/users', label: 'Tài khoản & phân quyền', roles: ['ADMIN'], ready: true, end: false },
  { to: '/admin/messages', label: 'Tin nhắn khách hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/reviews', label: 'Đánh giá sản phẩm', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/vouchers', label: 'Mã giảm giá', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/settings', label: 'Cài đặt', roles: ['ADMIN'], ready: true, end: false },
]

export function getMenuForRole(role: string): AdminMenuItem[] {
  const result: AdminMenuItem[] = []
  for (let i = 0; i < ADMIN_MENU.length; i++) {
    const item = ADMIN_MENU[i]
    if (item.ready && hasRole(role, item.roles)) {
      result.push(item)
    }
  }
  return result
}

export function isStoreBlockedRole(role: string): boolean {
  return role === 'SALE' || role === 'TECHNICIAN'
}

export function getLandingPath(role: string): string {
  if (role === 'SALE') {
    return '/admin/todo'
  }
  if (role === 'TECHNICIAN') {
    return '/admin/assembly'
  }
  return '/admin'
}

export function isMenuItemActive(item: AdminMenuItem, pathname: string, isActive: boolean): boolean {
  if (!isActive) {
    return false
  }
  if (item.to === '/admin/orders' && pathname.startsWith('/admin/orders/new')) {
    return false
  }
  return true
}

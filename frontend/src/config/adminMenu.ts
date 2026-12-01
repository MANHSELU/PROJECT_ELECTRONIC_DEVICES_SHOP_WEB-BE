import type { AdminRole } from '../types/staff'
import { hasRole } from '../utils/roles'

export interface AdminMenuItem {
  to: string
  label: string
  roles: AdminRole[]
  ready: boolean
  end: boolean
}

export interface AdminMenuGroup {
  title: string
  items: AdminMenuItem[]
}

export const ADMIN_MENU_GROUPS: AdminMenuGroup[] = [
  {
    title: 'Tổng quan',
    items: [
      { to: '/admin', label: 'Bảng thống kê', roles: ['ADMIN'], ready: true, end: true },
      { to: '/admin/todo', label: 'Việc cần làm', roles: ['ADMIN', 'SALE'], ready: true, end: false },
    ],
  },
  {
    title: 'Bán hàng',
    items: [
      { to: '/admin/quotes', label: 'Báo giá', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/orders/new', label: 'Lên đơn tại quầy', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/orders', label: 'Quản lý đơn hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/vouchers', label: 'Mã giảm giá', roles: ['ADMIN', 'SALE'], ready: true, end: false },
    ],
  },
  {
    title: 'Lắp ráp',
    items: [
      { to: '/admin/assembly', label: 'Hàng chờ lắp ráp', roles: ['ADMIN', 'SALE', 'TECHNICIAN'], ready: true, end: false },
    ],
  },
  {
    title: 'Kho hàng',
    items: [
      { to: '/admin/products', label: 'Sản phẩm', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/categories', label: 'Danh mục sản phẩm', roles: ['ADMIN'], ready: true, end: false },
      { to: '/admin/stock-receipts', label: 'Phiếu nhập kho', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/procurements', label: 'Đặt hàng nhà cung cấp', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/suppliers', label: 'Nhà cung cấp', roles: ['ADMIN', 'SALE'], ready: true, end: false },
    ],
  },
  {
    title: 'Chăm sóc khách hàng',
    items: [
      { to: '/admin/messages', label: 'Tin nhắn khách hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
      { to: '/admin/reviews', label: 'Đánh giá sản phẩm', roles: ['ADMIN', 'SALE'], ready: true, end: false },
    ],
  },
  {
    title: 'Hệ thống',
    items: [
      { to: '/admin/users', label: 'Tài khoản', roles: ['ADMIN'], ready: true, end: false },
      { to: '/admin/settings', label: 'Cài đặt', roles: ['ADMIN'], ready: true, end: false },
    ],
  },
]

export function getMenuGroupsForRole(role: string): AdminMenuGroup[] {
  const result: AdminMenuGroup[] = []
  for (let i = 0; i < ADMIN_MENU_GROUPS.length; i++) {
    const group = ADMIN_MENU_GROUPS[i]
    const items: AdminMenuItem[] = []
    for (let j = 0; j < group.items.length; j++) {
      const item = group.items[j]
      if (item.ready && hasRole(role, item.roles)) {
        items.push(item)
      }
    }
    if (items.length > 0) {
      result.push({ title: group.title, items: items })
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

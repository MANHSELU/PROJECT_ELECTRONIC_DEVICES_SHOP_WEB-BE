import type { AdminRole } from '../types/staff'
import { hasRole, isStaffRole } from '../utils/roles'

export interface AdminMenuItem {
  to: string
  label: string
  roles: AdminRole[]
  ready: boolean
  end: boolean
}

export const ADMIN_MENU: AdminMenuItem[] = [
  { to: '/admin', label: 'Thống kê cửa hàng', roles: ['ADMIN'], ready: true, end: true },
  { to: '/admin/todo', label: 'Tổng quan', roles: ['SALE'], ready: true, end: false },
  { to: '/admin/orders', label: 'Đơn hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/customers', label: 'Khách hàng', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/receipts', label: 'Phiếu thu', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/shifts', label: 'Chốt ca', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/orders/new', label: 'Lên đơn tại quầy', roles: ['SALE'], ready: true, end: false },
  { to: '/admin/quotes', label: 'Báo giá', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/pc-builder', label: 'Build PC', roles: ['SALE'], ready: true, end: false },
  { to: '/admin/procurements', label: 'Đặt hàng nhà cung cấp', roles: ['SALE'], ready: true, end: false },
  { to: '/admin/assembly', label: 'Lắp ráp máy', roles: ['ADMIN', 'SALE', 'TECHNICIAN'], ready: true, end: false },
  { to: '/admin/warranties', label: 'Bảo hành', roles: ['ADMIN', 'SALE', 'TECHNICIAN'], ready: true, end: false },
  { to: '/admin/products', label: 'Sản phẩm', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/stock-receipts', label: 'Nhập kho', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/suppliers', label: 'Nhà cung cấp', roles: ['ADMIN', 'SALE'], ready: true, end: false },
  { to: '/admin/categories', label: 'Danh mục sản phẩm', roles: ['ADMIN'], ready: true, end: false },
  { to: '/admin/users', label: 'Tài khoản & phân quyền', roles: ['ADMIN'], ready: true, end: false },
  { to: '/admin/messages', label: 'Tin nhắn', roles: ['ADMIN', 'SALE'], ready: true, end: false },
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

export interface AdminMenuGroup {
  title: string
  items: AdminMenuItem[]
}

interface GroupDefinition {
  title: string
  paths: string[]
}

const ADMIN_GROUPS: GroupDefinition[] = [
  { title: 'Tổng quan', paths: ['/admin'] },
  { title: 'Bán hàng', paths: ['/admin/orders', '/admin/quotes', '/admin/vouchers'] },
  { title: 'Khách hàng', paths: ['/admin/customers', '/admin/messages', '/admin/reviews', '/admin/warranties'] },
  { title: 'Thu chi', paths: ['/admin/receipts', '/admin/shifts'] },
  { title: 'Kho hàng', paths: ['/admin/products', '/admin/categories', '/admin/stock-receipts', '/admin/procurements', '/admin/suppliers'] },
  { title: 'Kỹ thuật', paths: ['/admin/assembly'] },
  { title: 'Hệ thống', paths: ['/admin/users', '/admin/settings'] },
]

function findMenuItem(items: AdminMenuItem[], path: string): AdminMenuItem | null {
  for (let i = 0; i < items.length; i++) {
    if (items[i].to === path) {
      return items[i]
    }
  }
  return null
}

const SALE_GROUPS: GroupDefinition[] = [
  { title: 'Tổng quan', paths: ['/admin/todo'] },
  { title: 'Bán hàng', paths: ['/admin/orders/new', '/admin/orders', '/admin/quotes', '/admin/pc-builder', '/admin/vouchers'] },
  { title: 'Khách hàng', paths: ['/admin/customers', '/admin/messages', '/admin/reviews', '/admin/warranties'] },
  { title: 'Thu chi', paths: ['/admin/receipts', '/admin/shifts'] },
  { title: 'Kho hàng', paths: ['/admin/products', '/admin/stock-receipts', '/admin/procurements', '/admin/suppliers'] },
  { title: 'Kỹ thuật', paths: ['/admin/assembly'] },
]

const TECHNICIAN_GROUPS: GroupDefinition[] = [{ title: 'Kỹ thuật', paths: ['/admin/assembly', '/admin/warranties'] }]

function getGroupDefinitions(role: string): GroupDefinition[] {
  if (role === 'SALE') {
    return SALE_GROUPS
  }
  if (role === 'TECHNICIAN') {
    return TECHNICIAN_GROUPS
  }
  return ADMIN_GROUPS
}

export function getMenuGroupsForRole(role: string): AdminMenuGroup[] {
  const items = getMenuForRole(role)
  const definitions = getGroupDefinitions(role)
  const groups: AdminMenuGroup[] = []
  for (let i = 0; i < definitions.length; i++) {
    const groupItems: AdminMenuItem[] = []
    for (let j = 0; j < definitions[i].paths.length; j++) {
      const item = findMenuItem(items, definitions[i].paths[j])
      if (item !== null) {
        groupItems.push(item)
      }
    }
    if (groupItems.length > 0) {
      groups.push({ title: definitions[i].title, items: groupItems })
    }
  }
  return groups
}

export function isStoreBlockedRole(role: string): boolean {
  return isStaffRole(role)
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

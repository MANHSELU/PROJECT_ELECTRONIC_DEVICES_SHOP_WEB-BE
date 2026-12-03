const ADMIN_AREA_ROLES: string[] = ['ADMIN', 'SALE', 'TECHNICIAN']

export function isStaffRole(role: string): boolean {
  return ADMIN_AREA_ROLES.includes(role)
}

export function hasRole(role: string, allowed: string[]): boolean {
  for (let i = 0; i < allowed.length; i++) {
    if (allowed[i] === role) {
      return true
    }
  }
  return false
}

export function canDoSales(role: string): boolean {
  return role === 'SALE'
}

export function getRoleLabel(role: string): string {
  if (role === 'ADMIN') {
    return 'Quản trị viên'
  }
  if (role === 'SALE') {
    return 'Nhân viên bán hàng'
  }
  if (role === 'TECHNICIAN') {
    return 'Kỹ thuật viên'
  }
  if (role === 'MEMBER') {
    return 'Khách hàng'
  }
  return role
}

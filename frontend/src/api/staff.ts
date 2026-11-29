import { ApiError, request } from './client'
import type { AdminUser } from '../types/admin'
import type { ChangeableRole, CreateStaffRequest } from '../types/staff'

export function createStaff(data: CreateStaffRequest): Promise<AdminUser> {
  return request<AdminUser>('POST', '/api/admin/staff', data)
}

export function changeUserRole(userId: number, role: ChangeableRole): Promise<AdminUser> {
  return request<AdminUser>('PATCH', '/api/admin/users/' + userId + '/role', { role: role })
}

export function getStaffErrorText(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Bạn không có quyền thực hiện thao tác này'
    }
    if (error.status === 409) {
      return 'Email đã được sử dụng, hãy chọn email khác'
    }
    if (error.status === 404) {
      return 'Không tìm thấy người dùng'
    }
    if (error.message !== '' && error.message !== 'Forbidden') {
      return error.message
    }
  }
  return fallback
}

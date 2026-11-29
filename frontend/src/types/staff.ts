export type AdminRole = 'ADMIN' | 'SALE' | 'TECHNICIAN'

export type StaffRole = 'SALE' | 'TECHNICIAN'

export type ChangeableRole = 'MEMBER' | 'SALE' | 'TECHNICIAN'

export interface CreateStaffRequest {
  name: string
  email: string
  password: string
  role: StaffRole
}

export interface ChangeRoleRequest {
  role: ChangeableRole
}

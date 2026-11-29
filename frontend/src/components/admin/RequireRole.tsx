import type { ReactNode } from 'react'
import { useAuth } from '../../context/AuthContext'
import { getLandingPath } from '../../config/adminMenu'
import type { AdminRole } from '../../types/staff'
import { hasRole } from '../../utils/roles'
import ForbiddenCard from './ForbiddenCard'

interface RequireRoleProps {
  roles: AdminRole[]
  children: ReactNode
}

export default function RequireRole({ roles, children }: RequireRoleProps) {
  const { user } = useAuth()
  if (user === null || !hasRole(user.role, roles)) {
    let homePath = '/admin'
    if (user !== null) {
      homePath = getLandingPath(user.role)
    }
    return <ForbiddenCard text="Vai trò của bạn không được dùng trang này." homePath={homePath} homeLabel="Về trang chính" />
  }
  return <>{children}</>
}

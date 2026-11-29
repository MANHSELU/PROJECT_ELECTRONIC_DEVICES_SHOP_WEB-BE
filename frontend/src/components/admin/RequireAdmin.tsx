import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../../context/AuthContext'
import { isStaffRole } from '../../utils/roles'
import ForbiddenCard from './ForbiddenCard'

export default function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return <p className="p-8 text-muted">Đang tải...</p>
  }
  if (user === null) {
    return <Navigate to="/common/login" replace />
  }
  if (!isStaffRole(user.role)) {
    return (
      <main>
        <ForbiddenCard text="Chỉ nhân viên cửa hàng mới được vào khu vực này." homePath="/" homeLabel="Về trang chủ" />
      </main>
    )
  }
  return <>{children}</>
}

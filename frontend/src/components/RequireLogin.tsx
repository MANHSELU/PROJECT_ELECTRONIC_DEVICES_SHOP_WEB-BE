import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

// Trang cần đăng nhập: chưa đăng nhập thì chuyển về trang login
export default function RequireLogin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return <p className="p-8 text-muted">Đang tải...</p>
  }
  if (user === null) {
    return <Navigate to="/common/login" replace />
  }
  return <>{children}</>
}

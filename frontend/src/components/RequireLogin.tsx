import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../context/AuthContext'

export default function RequireLogin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return <p className="p-8 text-center text-muted" role="status">Đang tải...</p>
  }
  if (user === null) {
    return <Navigate to="/common/login" replace />
  }
  return <>{children}</>
}

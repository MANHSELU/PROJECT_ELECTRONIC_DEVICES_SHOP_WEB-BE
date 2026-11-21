import { Link, Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../../context/AuthContext'

export default function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return <p className="p-8 text-muted">Đang tải...</p>
  }
  if (user === null) {
    return <Navigate to="/common/login" replace />
  }
  if (user.role !== 'ADMIN') {
    return (
      <main className="mx-auto mt-16 max-w-md p-4">
        <div className="gradient-card">
          <div className="p-8 text-center">
            <p className="mb-2 font-mono text-4xl font-bold text-gradient">403</p>
            <h1 className="mb-2 font-display text-2xl font-bold uppercase tracking-wide text-heading">Không có quyền truy cập</h1>
            <p className="mb-4 text-muted">Chỉ quản trị viên mới được vào khu vực này.</p>
            <Link to="/" className="btn btn-primary">
              Về trang chủ
            </Link>
          </div>
        </div>
      </main>
    )
  }
  return <>{children}</>
}

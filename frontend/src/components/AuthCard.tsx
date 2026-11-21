import type { ReactNode } from 'react'

// Khung thẻ trắng ở giữa trang cho các form đăng nhập/đăng ký
export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="mb-4 text-2xl font-bold text-navy">{title}</h1>
        {children}
      </div>
    </div>
  )
}

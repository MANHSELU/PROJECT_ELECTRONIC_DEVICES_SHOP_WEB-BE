import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import NotificationBell from '../NotificationBell'
import UnreadMessagesBadge from '../UnreadMessagesBadge'
import ThemeToggle from '../ThemeToggle'

interface MenuItem {
  to: string
  label: string
  end: boolean
}

const MENU: MenuItem[] = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/products', label: 'Sản phẩm', end: false },
  { to: '/admin/categories', label: 'Danh mục', end: false },
  { to: '/admin/orders', label: 'Đơn hàng', end: false },
  { to: '/admin/users', label: 'Người dùng', end: false },
  { to: '/admin/messages', label: 'Tin nhắn', end: false },
  { to: '/admin/reviews', label: 'Đánh giá', end: false },
  { to: '/admin/vouchers', label: 'Mã giảm giá', end: false },
  { to: '/admin/settings', label: 'Cài đặt', end: false },
]

function getLinkClass(isActive: boolean): string {
  if (isActive) {
    return 'block rounded bg-white px-3 py-2 font-semibold text-navy'
  }
  return 'block rounded px-3 py-2 text-white hover:bg-slate-700'
}

// Khung trang quản trị: thanh bên trái + thanh trên cùng
export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="bg-navy p-4 md:w-56 md:shrink-0">
        <p className="mb-4 font-mono text-lg font-bold text-white">Quản trị</p>
        <nav aria-label="Menu quản trị" className="flex flex-wrap gap-1 md:flex-col">
          {MENU.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => getLinkClass(isActive)}>
              {item.label}
              {item.to === '/admin/messages' && <UnreadMessagesBadge admin={true} />}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-line bg-card px-4 py-3">
          <Link to="/" className="text-sm text-info underline">
            Về cửa hàng
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <NotificationBell />
            <ThemeToggle className="text-heading hover:bg-soft" />
            <span className="text-muted">{user ? user.userName : ''}</span>
            <button type="button" onClick={handleLogout} className="font-semibold text-heading hover:underline">
              Đăng xuất
            </button>
          </div>
        </header>
        <main className="page-fade flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import NotificationBell from '../NotificationBell'
import UnreadMessagesBadge from '../UnreadMessagesBadge'
import ThemeToggle from '../ThemeToggle'
import { getMenuForRole, isMenuItemActive, isStoreBlockedRole } from '../../config/adminMenu'
import type { AdminMenuItem } from '../../config/adminMenu'
import { getRoleLabel } from '../../utils/roles'
import ShiftStatusChip from './ShiftStatusChip'

function getLinkClass(isActive: boolean): string {
  const base = 'notch-sm flex items-center gap-2 border-l-2 px-3 py-2 font-display tracking-wide transition-colors '
  if (isActive) {
    return base + 'border-cyan-300 bg-cyan-400/10 font-semibold text-cyan-200 shadow-[inset_12px_0_16px_-12px_rgba(34,211,238,0.6)]'
  }
  return base + 'border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState<boolean>(false)

  let menu: AdminMenuItem[] = []
  let roleLabel = ''
  let showStoreLink = true
  let showShiftChip = false
  if (user !== null) {
    showShiftChip = user.role === 'ADMIN' || user.role === 'SALE'
    menu = getMenuForRole(user.role)
    roleLabel = getRoleLabel(user.role)
    if (isStoreBlockedRole(user.role)) {
      showStoreLink = false
    }
  }
  if (menu.length === 0) {
    menu = [{ to: '/admin', label: 'Trang chính', roles: [], ready: true, end: true }]
  }

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  let sidebarClass = 'fixed inset-y-0 left-0 z-40 w-60 -translate-x-full transform bg-[#07080D] p-4 transition-transform md:static md:w-56 md:shrink-0 md:translate-x-0 '
  if (menuOpen) {
    sidebarClass = 'fixed inset-y-0 left-0 z-40 w-60 translate-x-0 transform bg-[#07080D] p-4 transition-transform md:static md:w-56 md:shrink-0 '
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {menuOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setMenuOpen(false)} aria-hidden="true" />
      )}

      <aside className={sidebarClass + 'border-r border-line print:hidden'}>
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="font-display text-lg font-bold uppercase tracking-widest">
              <span className="text-gradient">NeonRig</span>
            </p>
            {roleLabel !== '' && (
              <p className="notch-sm mt-1 inline-block border border-cyan-400/30 px-2 py-0.5 font-display text-[11px] uppercase tracking-wide text-cyan-200">{roleLabel}</p>
            )}
          </div>
          <button
            type="button"
            className="rounded p-1 text-slate-300 hover:text-white md:hidden"
            aria-label="Đóng menu"
            onClick={() => setMenuOpen(false)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <nav aria-label="Menu quản trị" className="flex flex-col gap-1">
          {menu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => getLinkClass(isMenuItemActive(item, location.pathname, isActive))}
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
              {item.to === '/admin/messages' && <UnreadMessagesBadge admin={true} />}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 print:hidden flex items-center justify-between gap-2 border-b border-line bg-card/80 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded p-1 text-heading hover:bg-soft md:hidden"
              aria-label="Mở menu quản trị"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            {showStoreLink && (
              <Link to="/" className="text-sm font-semibold text-brand hover:underline">
                Về cửa hàng
              </Link>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            {showShiftChip && <ShiftStatusChip />}
            <NotificationBell />
            <ThemeToggle className="icon-button" />
            <span className="hidden text-muted sm:inline">{user ? user.userName : ''}</span>
            <button type="button" onClick={handleLogout} className="font-display font-semibold tracking-wide text-heading hover:text-brand">
              Đăng xuất
            </button>
          </div>
        </header>
        <main className="page-fade flex-1 p-4 md:p-6 print:p-0">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

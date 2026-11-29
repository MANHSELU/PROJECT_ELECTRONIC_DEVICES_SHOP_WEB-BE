import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useClickOutside } from '../hooks/useClickOutside'

interface MenuLinkProps {
  to: string
  text: string
  onPick: () => void
}

function MenuLink({ to, text, onPick }: MenuLinkProps) {
  return (
    <li>
      <Link to={to} onClick={onPick} className="row-glow block px-4 py-2 text-sm text-ink hover:text-accent">
        {text}
      </Link>
    </li>
  )
}

export default function UserMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState<boolean>(false)
  const boxRef = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
  }

  useClickOutside(boxRef, open, close)

  async function handleLogout() {
    setOpen(false)
    await logout()
    navigate('/')
  }

  if (user === null) {
    return null
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex items-center gap-2 px-2 py-1.5 text-sm text-ink hover:text-accent"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z" />
        </svg>
        <span className="max-w-[140px] truncate font-semibold">{user.userName}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
          <path d={open ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
        </svg>
      </button>

      {open && (
        <div className="notch absolute right-0 z-30 mt-2 w-56 border border-line bg-card shadow-lg" role="menu">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold text-heading">{user.userName}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
          </div>
          <ul className="py-1">
            <MenuLink to="/profile" text="Thông tin tài khoản" onPick={close} />
            <MenuLink to="/orders" text="Đơn hàng của tôi" onPick={close} />
            <MenuLink to="/favourites" text="Sản phẩm yêu thích" onPick={close} />
            {user.role !== 'ADMIN' && <MenuLink to="/messages" text="Tin nhắn với shop" onPick={close} />}
            {user.role === 'ADMIN' && <MenuLink to="/admin" text="Trang quản trị" onPick={close} />}
          </ul>
          <div className="border-t border-line py-1">
            <button
              type="button"
              onClick={handleLogout}
              className="row-glow block w-full px-4 py-2 text-left text-sm text-danger hover:text-danger"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

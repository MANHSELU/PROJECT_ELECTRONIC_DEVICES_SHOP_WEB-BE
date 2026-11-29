import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { SHOP_NAME_FIRST, SHOP_NAME_SECOND } from '../config/shopInfo'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'
import UnreadMessagesBadge from './UnreadMessagesBadge'
import UserMenu from './UserMenu'

const ICON_HOME = 'M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6'
const ICON_PRODUCTS = 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z'
const ICON_SUPPORT = 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4zM17 14h3v5h-3z'
const ICON_HEART = 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z'
const ICON_ORDERS = 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6'
const ICON_MESSAGE = 'M4 5h16v11H8l-4 4z'
const ICON_ADMIN = 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'
const ICON_CART = 'M3 4h2l2.4 11h11L21 7H6.2M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2zM18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2z'

function NavIcon({ path }: { path: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

interface NavItemProps {
  to: string
  text: string
  icon: string
  end: boolean
}

function NavItem({ to, text, icon, end }: NavItemProps) {
  return (
    <NavLink to={to} end={end} className="nav-link flex items-center gap-1.5">
      <NavIcon path={icon} />
      {text}
    </NavLink>
  )
}

export default function Header() {
  const { user } = useAuth()
  const { count, bump } = useCart()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState<string>('')

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    navigate('/products?keyword=' + encodeURIComponent(keyword))
  }

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page/75 text-ink backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-3 md:gap-4">
        <Link to="/" className="font-display text-xl font-bold uppercase tracking-wider">
          <span className="text-gradient">{SHOP_NAME_FIRST}</span>
          <span className="text-heading">{SHOP_NAME_SECOND}</span>
        </Link>

        <form onSubmit={handleSearch} className="order-last flex w-full md:order-none md:w-auto md:flex-1" role="search">
          <label htmlFor="header-search" className="sr-only">
            Tìm theo tên hoặc mã linh kiện
          </label>
          <input
            id="header-search"
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm CPU, VGA, RAM, SSD..."
            className="input-field rounded-r-none"
          />
          <button type="submit" className="btn btn-primary rounded-none">
            Tìm
          </button>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          {user ? (
            <>
              <UserMenu />
              <NotificationBell />
            </>
          ) : (
            <div className="mr-2 flex items-center gap-4 text-sm">
              <Link to="/common/login" className="nav-link">
                Đăng nhập
              </Link>
              <Link to="/register" className="nav-link">
                Đăng ký
              </Link>
            </div>
          )}
          <ThemeToggle className="icon-button" />
        </div>
      </div>

      <nav className="mx-auto mt-2 flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line/60 px-4 py-2 text-sm" aria-label="Điều hướng chính">
        <div className="flex flex-wrap items-center gap-5">
          <NavItem to="/" text="Trang chủ" icon={ICON_HOME} end={true} />
          <NavItem to="/products" text="Sản phẩm" icon={ICON_PRODUCTS} end={false} />
          <NavItem to="/chinh-sach/van-chuyen" text="Hỗ trợ" icon={ICON_SUPPORT} end={false} />
        </div>
        <div className="flex flex-wrap items-center gap-5">
          {user && <NavItem to="/favourites" text="Yêu thích" icon={ICON_HEART} end={false} />}
          {user && <NavItem to="/orders" text="Đơn hàng" icon={ICON_ORDERS} end={false} />}
          {user && user.role !== 'ADMIN' && (
            <NavLink to="/messages" className="nav-link flex items-center gap-1.5">
              <NavIcon path={ICON_MESSAGE} />
              Tin nhắn
              <UnreadMessagesBadge admin={false} />
            </NavLink>
          )}
          {user && user.role === 'ADMIN' && <NavItem to="/admin" text="Quản trị" icon={ICON_ADMIN} end={false} />}
          <NavLink to="/cart" className="nav-link flex items-center gap-1.5" aria-label={'Giỏ hàng, ' + count + ' sản phẩm'}>
            <NavIcon path={ICON_CART} />
            <span>Giỏ hàng</span>
            <span key={bump} className="cart-bump inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-on-fill">
              {count}
            </span>
          </NavLink>
        </div>
      </nav>
    </header>
  )
}

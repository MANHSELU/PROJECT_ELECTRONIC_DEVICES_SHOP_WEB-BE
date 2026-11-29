import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { SHOP_NAME_FIRST, SHOP_NAME_SECOND } from '../config/shopInfo'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import NotificationBell from './NotificationBell'
import ThemeToggle from './ThemeToggle'
import UnreadMessagesBadge from './UnreadMessagesBadge'
import UserMenu from './UserMenu'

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

      <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-2 text-sm md:gap-6" aria-label="Điều hướng chính">
        <Link to="/products" className="nav-link">
          Sản phẩm
        </Link>
        <Link to="/cart" className="nav-link relative" aria-label={'Giỏ hàng, ' + count + ' sản phẩm'}>
          <span>Giỏ hàng</span>
          <span key={bump} className="cart-bump ml-1 inline-block rounded-full bg-accent px-2 py-0.5 text-xs font-bold text-on-fill">
            {count}
          </span>
        </Link>
        {user && (
          <>
            <Link to="/favourites" className="nav-link">
              Yêu thích
            </Link>
            <Link to="/orders" className="nav-link">
              Đơn hàng
            </Link>
            {user.role !== 'ADMIN' && (
              <Link to="/messages" className="nav-link">
                Tin nhắn
                <UnreadMessagesBadge admin={false} />
              </Link>
            )}
            {user.role === 'ADMIN' && (
              <Link to="/admin" className="nav-link">
                Quản trị
              </Link>
            )}
          </>
        )}
      </nav>
    </header>
  )
}

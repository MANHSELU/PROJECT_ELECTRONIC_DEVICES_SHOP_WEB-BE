import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import NotificationBell from './NotificationBell'
import UnreadMessagesBadge from './UnreadMessagesBadge'
import ThemeToggle from './ThemeToggle'

export default function Header() {
  const { user, logout } = useAuth()
  const { count, bump } = useCart()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState<string>('')

  // Tìm kiếm: chuyển sang trang danh sách kèm từ khóa
  function handleSearch(event: FormEvent) {
    event.preventDefault()
    navigate('/products?keyword=' + encodeURIComponent(keyword))
  }

  // Đăng xuất rồi về trang chủ
  async function handleLogout() {
    await logout()
    navigate('/')
  }

  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-4 py-3">
        <Link to="/" className="font-mono text-xl font-bold">
          SaleProject
        </Link>

        <form onSubmit={handleSearch} className="flex min-w-[280px] flex-1" role="search">
          <label htmlFor="header-search" className="sr-only">
            Tìm theo tên hoặc mã linh kiện
          </label>
          <input
            id="header-search"
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm theo tên hoặc mã linh kiện (ESP32, 10k...)"
            className="w-full rounded-l px-3 py-2 text-ink"
          />
          <button type="submit" className="rounded-r border border-white bg-navy px-4 py-2 font-semibold hover:bg-slate-700">
            Tìm
          </button>
        </form>

        <nav className="flex flex-wrap items-center gap-4" aria-label="Tài khoản">
          <Link to="/cart" className="relative" aria-label={'Giỏ hàng, ' + count + ' sản phẩm'}>
            <span>Giỏ hàng</span>
            <span key={bump} className="cart-bump ml-1 inline-block rounded-full bg-white px-2 py-0.5 text-xs font-bold text-navy">
              {count}
            </span>
          </Link>
          {user ? (
            <>
              <Link to="/favourites" className="hover:underline">
                Yêu thích
              </Link>
              <Link to="/orders" className="hover:underline">
                Đơn hàng
              </Link>
              {user.role !== 'ADMIN' && (
                <Link to="/messages" className="hover:underline">
                  Tin nhắn
                  <UnreadMessagesBadge admin={false} />
                </Link>
              )}
              <NotificationBell />
              <Link to="/profile" className="hover:underline">
                {user.userName}
              </Link>
              <button type="button" onClick={handleLogout} className="hover:underline">
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link to="/common/login" className="hover:underline">
                Đăng nhập
              </Link>
              <Link to="/register" className="hover:underline">
                Đăng ký
              </Link>
            </>
          )}
          <ThemeToggle className="hover:bg-white/10" />
        </nav>
      </div>
    </header>
  )
}

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { ADMIN_MENU } from '../config/adminMenu'
import { setPageTitle } from '../hooks/usePageTitle'

const STORE_TITLES: { path: string; title: string }[] = [
  { path: '/common/login', title: 'Đăng nhập' },
  { path: '/register', title: 'Đăng ký' },
  { path: '/forgot-password', title: 'Quên mật khẩu' },
  { path: '/profile', title: 'Hồ sơ của tôi' },
  { path: '/products', title: 'Sản phẩm' },
  { path: '/cart', title: 'Giỏ hàng' },
  { path: '/checkout', title: 'Thanh toán' },
  { path: '/orders', title: 'Đơn hàng của tôi' },
  { path: '/messages', title: 'Tin nhắn hỗ trợ' },
  { path: '/favourites', title: 'Sản phẩm yêu thích' },
  { path: '/chinh-sach', title: 'Chính sách' },
  { path: '/gioi-thieu', title: 'Giới thiệu' },
  { path: '/tin-tuc', title: 'Tin tức' },
  { path: '/bao-gia', title: 'Báo giá' },
]

function isUnder(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(path + '/')
}

function findTitle(pathname: string): string {
  if (isUnder(pathname, '/admin')) {
    let title = 'Quản trị'
    for (const item of ADMIN_MENU) {
      if (item.to !== '/admin' && isUnder(pathname, item.to)) {
        title = item.label
      }
    }
    return title
  }
  for (const item of STORE_TITLES) {
    if (isUnder(pathname, item.path)) {
      return item.title
    }
  }
  return ''
}

export default function PageTitle() {
  const { pathname } = useLocation()

  useEffect(() => {
    setPageTitle(findTitle(pathname))
  }, [pathname])

  return null
}

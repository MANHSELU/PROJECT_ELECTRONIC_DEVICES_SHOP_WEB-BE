import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { getCart } from '../api/cart'
import { useAuth } from './AuthContext'
import type { Cart } from '../types/cart'
import { isStaffRole } from '../utils/roles'

interface CartContextValue {
  cart: Cart | null
  count: number
  bump: number
  refreshCart: () => Promise<void>
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  // bump tăng mỗi lần giỏ đổi để badge chạy hiệu ứng nảy
  const [bump, setBump] = useState<number>(0)

  // Tải lại giỏ hàng từ backend
  async function refreshCart() {
    if (user === null || isStaffRole(user.role)) {
      setCart(null)
      return
    }
    try {
      const data = await getCart()
      setCart(data)
      setBump((old) => old + 1)
    } catch (error) {
      setCart(null)
    }
  }

  // Đăng nhập hoặc đăng xuất thì tải lại giỏ
  useEffect(() => {
    refreshCart()
  }, [user])

  let count = 0
  if (cart !== null) {
    count = cart.totalItems
  }

  return <CartContext.Provider value={{ cart, count, bump, refreshCart }}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext)
  if (value === null) {
    throw new Error('useCart phải nằm trong CartProvider')
  }
  return value
}

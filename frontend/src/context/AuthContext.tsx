import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { getProfile } from '../api/auth'
import { logoutApi } from '../api/logout'
import type { Profile } from '../types/auth'

interface AuthContextValue {
  user: Profile | null
  loading: boolean
  refreshUser: () => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null)
  const [loading, setLoading] = useState<boolean>(true)

  // Hỏi backend xem đã đăng nhập chưa (có cookie hợp lệ không)
  async function refreshUser() {
    try {
      const profile = await getProfile()
      setUser(profile)
    } catch (error) {
      setUser(null)
    }
    setLoading(false)
  }

  // Đăng xuất: gọi backend (nếu có) rồi xóa user ở client
  async function logout() {
    await logoutApi()
    setUser(null)
  }

  // Chạy một lần khi mở trang
  useEffect(() => {
    refreshUser()
  }, [])

  const value: AuthContextValue = { user, loading, refreshUser, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// Hook để các trang lấy thông tin đăng nhập
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (value === null) {
    throw new Error('useAuth phải nằm trong AuthProvider')
  }
  return value
}

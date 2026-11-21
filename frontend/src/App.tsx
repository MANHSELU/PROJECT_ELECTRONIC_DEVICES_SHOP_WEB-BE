import { Route, Routes } from 'react-router-dom'
import AdminLayout from './components/admin/AdminLayout'
import RequireAdmin from './components/admin/RequireAdmin'
import Layout from './components/Layout'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import RequireLogin from './components/RequireLogin'
import ComingSoonPage from './pages/ComingSoonPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ProfilePage from './pages/ProfilePage'
import RegisterPage from './pages/RegisterPage'

// Danh sách đường dẫn. Các trang "coming soon" sẽ được thay bằng trang thật sau
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/common/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route
          path="/profile"
          element={
            <RequireLogin>
              <ProfilePage />
            </RequireLogin>
          }
        />

        <Route path="/products" element={<ComingSoonPage title="Danh sách sản phẩm" />} />
        <Route path="/products/:id" element={<ComingSoonPage title="Chi tiết sản phẩm" />} />
        <Route path="/cart" element={<ComingSoonPage title="Giỏ hàng" />} />
        <Route path="/checkout" element={<ComingSoonPage title="Thanh toán" />} />
        <Route path="/orders" element={<ComingSoonPage title="Đơn hàng của tôi" />} />
        <Route path="/orders/:id" element={<ComingSoonPage title="Chi tiết đơn hàng" />} />
        <Route path="*" element={<ComingSoonPage title="Không tìm thấy trang" />} />
      </Route>

      {/* Khu vực quản trị: có khung riêng, chỉ ADMIN được vào */}
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboardPage />} />
      </Route>
    </Routes>
  )
}

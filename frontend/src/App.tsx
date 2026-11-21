import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireLogin from './components/RequireLogin'
import ComingSoonPage from './pages/ComingSoonPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import ProductDetailPage from './pages/ProductDetailPage'
import ProductListPage from './pages/ProductListPage'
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

        <Route path="/products" element={<ProductListPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<ComingSoonPage title="Giỏ hàng" />} />
        <Route path="/checkout" element={<ComingSoonPage title="Thanh toán" />} />
        <Route path="/orders" element={<ComingSoonPage title="Đơn hàng của tôi" />} />
        <Route path="/orders/:id" element={<ComingSoonPage title="Chi tiết đơn hàng" />} />
        <Route path="/admin" element={<ComingSoonPage title="Quản trị" />} />
        <Route path="*" element={<ComingSoonPage title="Không tìm thấy trang" />} />
      </Route>
    </Routes>
  )
}

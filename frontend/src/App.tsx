import { Route, Routes } from 'react-router-dom'
import AdminLayout from './components/admin/AdminLayout'
import RequireAdmin from './components/admin/RequireAdmin'
import RequireRole from './components/admin/RequireRole'
import Layout from './components/Layout'
import PageTitle from './components/PageTitle'
import AdminAssemblyBoardPage from './pages/admin/AdminAssemblyBoardPage'
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage'
import AdminCounterOrderFormPage from './pages/admin/AdminCounterOrderFormPage'
import AdminCustomerProfilePage from './pages/admin/AdminCustomerProfilePage'
import AdminCustomersPage from './pages/admin/AdminCustomersPage'
import AdminHomePage from './pages/admin/AdminHomePage'
import AdminMessagesPage from './pages/admin/AdminMessagesPage'
import AdminOrderDetailPage from './pages/admin/AdminOrderDetailPage'
import AdminOrdersPage from './pages/admin/AdminOrdersPage'
import AdminPcBuilderPage from './pages/admin/AdminPcBuilderPage'
import AdminProductFormPage from './pages/admin/AdminProductFormPage'
import AdminProcurementsPage from './pages/admin/AdminProcurementsPage'
import AdminProductsPage from './pages/admin/AdminProductsPage'
import AdminReviewsPage from './pages/admin/AdminReviewsPage'
import AdminSettingsPage from './pages/admin/AdminSettingsPage'
import AdminQuoteFormPage from './pages/admin/AdminQuoteFormPage'
import AdminQuotesPage from './pages/admin/AdminQuotesPage'
import AdminStockReceiptFormPage from './pages/admin/AdminStockReceiptFormPage'
import AdminStockReceiptsPage from './pages/admin/AdminStockReceiptsPage'
import AdminSuppliersPage from './pages/admin/AdminSuppliersPage'
import AdminTodoPage from './pages/admin/AdminTodoPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminVouchersPage from './pages/admin/AdminVouchersPage'
import AdminWarrantiesPage from './pages/admin/AdminWarrantiesPage'
import AdminWarrantyDetailPage from './pages/admin/AdminWarrantyDetailPage'
import AdminWarrantyFormPage from './pages/admin/AdminWarrantyFormPage'
import WarrantyPrintPage from './pages/WarrantyPrintPage'
import RequireLogin from './components/RequireLogin'
import CartPage from './pages/CartPage'
import CheckoutPage from './pages/CheckoutPage'
import ComingSoonPage from './pages/ComingSoonPage'
import FavouritesPage from './pages/FavouritesPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import MessagesPage from './pages/MessagesPage'
import OrderDetailPage from './pages/OrderDetailPage'
import OrdersPage from './pages/OrdersPage'
import PolicyPage from './pages/PolicyPage'
import AboutPage from './pages/AboutPage'
import NewsListPage from './pages/NewsListPage'
import NewsDetailPage from './pages/NewsDetailPage'
import ProductDetailPage from './pages/ProductDetailPage'
import ProductListPage from './pages/ProductListPage'
import ProfilePage from './pages/ProfilePage'
import PublicQuotePage from './pages/PublicQuotePage'
import QuotePrintPage from './pages/QuotePrintPage'
import RegisterPage from './pages/RegisterPage'
import AdminReceiptsPage from './pages/admin/AdminReceiptsPage'
import AdminShiftDetailPage from './pages/admin/AdminShiftDetailPage'
import AdminShiftsPage from './pages/admin/AdminShiftsPage'
import OrderInvoicePage from './pages/OrderInvoicePage'
import ReceiptPrintPage from './pages/ReceiptPrintPage'
import ShiftPrintPage from './pages/ShiftPrintPage'

// Danh sách đường dẫn. Các trang "coming soon" sẽ được thay bằng trang thật sau
export default function App() {
  return (
    <>
    <PageTitle />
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
        <Route path="/cart" element={<RequireLogin><CartPage /></RequireLogin>} />
        <Route path="/checkout" element={<RequireLogin><CheckoutPage /></RequireLogin>} />
        <Route path="/orders" element={<RequireLogin><OrdersPage /></RequireLogin>} />
        <Route path="/orders/:id" element={<RequireLogin><OrderDetailPage /></RequireLogin>} />
        <Route path="/messages" element={<RequireLogin><MessagesPage /></RequireLogin>} />
        <Route path="/favourites" element={<RequireLogin><FavouritesPage /></RequireLogin>} />
        <Route path="/chinh-sach/:slug" element={<PolicyPage />} />
        <Route path="/gioi-thieu" element={<AboutPage />} />
        <Route path="/tin-tuc" element={<NewsListPage />} />
        <Route path="/tin-tuc/:slug" element={<NewsDetailPage />} />
        <Route path="*" element={<ComingSoonPage title="Không tìm thấy trang" />} />
      </Route>

      <Route path="/bao-gia/:token" element={<PublicQuotePage />} />
      <Route
        path="/admin/quotes/:id/print"
        element={
          <RequireAdmin>
            <RequireRole roles={['ADMIN', 'SALE']}>
              <QuotePrintPage />
            </RequireRole>
          </RequireAdmin>
        }
      />

      <Route
        path="/admin/warranties/:id/print"
        element={
          <RequireAdmin>
            <RequireRole roles={['ADMIN', 'SALE', 'TECHNICIAN']}>
              <WarrantyPrintPage />
            </RequireRole>
          </RequireAdmin>
        }
      />

      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminHomePage />} />
        <Route path="products" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminProductsPage /></RequireRole>} />
        <Route path="products/new" element={<RequireRole roles={['ADMIN']}><AdminProductFormPage /></RequireRole>} />
        <Route path="products/:id/edit" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminProductFormPage /></RequireRole>} />
        <Route path="categories" element={<RequireRole roles={['ADMIN']}><AdminCategoriesPage /></RequireRole>} />
        <Route path="orders" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminOrdersPage /></RequireRole>} />
        <Route path="orders/new" element={<RequireRole roles={['SALE']}><AdminCounterOrderFormPage /></RequireRole>} />
        <Route path="orders/:id" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminOrderDetailPage /></RequireRole>} />
        <Route path="customers" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminCustomersPage /></RequireRole>} />
        <Route path="customers/:key" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminCustomerProfilePage /></RequireRole>} />
        <Route path="todo" element={<RequireRole roles={['SALE']}><AdminTodoPage /></RequireRole>} />
        <Route path="procurements" element={<RequireRole roles={['SALE']}><AdminProcurementsPage /></RequireRole>} />
        <Route path="assembly" element={<RequireRole roles={['ADMIN', 'SALE', 'TECHNICIAN']}><AdminAssemblyBoardPage /></RequireRole>} />
        <Route path="users" element={<RequireRole roles={['ADMIN']}><AdminUsersPage /></RequireRole>} />
        <Route path="messages" element={<RequireRole roles={['ADMIN', 'SALE', 'TECHNICIAN']}><AdminMessagesPage /></RequireRole>} />
        <Route path="reviews" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminReviewsPage /></RequireRole>} />
        <Route path="vouchers" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminVouchersPage /></RequireRole>} />
        <Route path="settings" element={<RequireRole roles={['ADMIN']}><AdminSettingsPage /></RequireRole>} />
        <Route path="suppliers" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminSuppliersPage /></RequireRole>} />
        <Route path="quotes" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminQuotesPage /></RequireRole>} />
        <Route path="quotes/new" element={<RequireRole roles={['SALE']}><AdminQuoteFormPage /></RequireRole>} />
        <Route path="quotes/:id" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminQuoteFormPage /></RequireRole>} />
        <Route path="pc-builder" element={<RequireRole roles={['SALE']}><AdminPcBuilderPage /></RequireRole>} />
        <Route path="stock-receipts" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminStockReceiptsPage /></RequireRole>} />
        <Route path="stock-receipts/new" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminStockReceiptFormPage /></RequireRole>} />
        <Route path="stock-receipts/:id" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminStockReceiptFormPage /></RequireRole>} />
        <Route path="receipts" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminReceiptsPage /></RequireRole>} />
        <Route path="shifts" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminShiftsPage /></RequireRole>} />
        <Route path="shifts/:id" element={<RequireRole roles={['ADMIN', 'SALE']}><AdminShiftDetailPage /></RequireRole>} />
        <Route path="warranties" element={<RequireRole roles={['ADMIN', 'SALE', 'TECHNICIAN']}><AdminWarrantiesPage /></RequireRole>} />
        <Route path="warranties/new" element={<RequireRole roles={['SALE']}><AdminWarrantyFormPage /></RequireRole>} />
        <Route path="warranties/:id" element={<RequireRole roles={['ADMIN', 'SALE', 'TECHNICIAN']}><AdminWarrantyDetailPage /></RequireRole>} />
      </Route>
      <Route path="/admin/orders/:id/invoice" element={<RequireAdmin><RequireRole roles={['ADMIN', 'SALE']}><OrderInvoicePage /></RequireRole></RequireAdmin>} />
      <Route path="/admin/receipts/:id/print" element={<RequireAdmin><RequireRole roles={['ADMIN', 'SALE']}><ReceiptPrintPage /></RequireRole></RequireAdmin>} />
      <Route path="/admin/shifts/:id/print" element={<RequireAdmin><RequireRole roles={['ADMIN', 'SALE']}><ShiftPrintPage /></RequireRole></RequireAdmin>} />
    </Routes>
    </>
  )
}

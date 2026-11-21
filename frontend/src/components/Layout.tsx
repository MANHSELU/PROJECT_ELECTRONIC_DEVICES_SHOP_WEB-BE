import { Outlet } from 'react-router-dom'
import Footer from './Footer'
import Header from './Header'

// Khung chung: header + nội dung trang + footer
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="page-fade flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

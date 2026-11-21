import { Outlet, useLocation } from 'react-router-dom'
import Footer from './Footer'
import Header from './Header'

export default function Layout() {
  const location = useLocation()

  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="page-glow" aria-hidden="true" />
      <Header />
      <main key={location.pathname} className="page-enter relative flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}

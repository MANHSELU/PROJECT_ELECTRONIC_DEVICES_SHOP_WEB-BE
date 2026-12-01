import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getLandingPath, isStoreBlockedRole } from '../config/adminMenu'
import Footer from './Footer'
import Header from './Header'

export default function Layout() {
  const location = useLocation()
  const { user } = useAuth()

  if (user !== null && isStoreBlockedRole(user.role)) {
    return <Navigate to={getLandingPath(user.role)} replace />
  }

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

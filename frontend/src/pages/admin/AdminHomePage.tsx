import { Navigate } from 'react-router-dom'
import { getLandingPath } from '../../config/adminMenu'
import { useAuth } from '../../context/AuthContext'
import AdminDashboardPage from './AdminDashboardPage'
import AdminAssemblyBoardPage from './AdminAssemblyBoardPage'

export default function AdminHomePage() {
  const { user } = useAuth()
  if (user === null) {
    return null
  }
  const landingPath = getLandingPath(user.role)
  if (landingPath !== '/admin') {
    return <Navigate to={landingPath} replace />
  }
  if (user.role === 'TECHNICIAN') {
    return <AdminAssemblyBoardPage />
  }
  return <AdminDashboardPage />
}

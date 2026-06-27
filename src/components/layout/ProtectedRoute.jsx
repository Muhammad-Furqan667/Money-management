import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Spinner from '../common/Spinner'

export default function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) {
    return <Spinner fullPage size={36} />
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return <Outlet />
}

import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../context/AuthContext.js'

export default function RequireAuth() {
  const { estaAutenticado } = useAuth()
  const location = useLocation()

  if (!estaAutenticado) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}

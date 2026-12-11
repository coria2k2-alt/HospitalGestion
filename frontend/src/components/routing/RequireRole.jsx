import { Navigate, Outlet } from 'react-router'
import { getHomeForRole, useAuth } from '../../context/AuthContext.js'

export default function RequireRole({ allowedRoles = [] }) {
  const { estaAutenticado, rol } = useAuth()
  const home = getHomeForRole(rol)

  if (!estaAutenticado) {
    return <Navigate to="/login" replace />
  }

  if (!allowedRoles.includes(rol)) {
    return <Navigate to={home === '/' ? '/login' : home} replace />
  }

  return <Outlet />
}

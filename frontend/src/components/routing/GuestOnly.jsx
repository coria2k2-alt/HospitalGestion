import { Navigate, Outlet, useLocation } from 'react-router'
import { getHomeForRole, useAuth } from '../../context/AuthContext.js'

function getDestination(from, home) {
  if (!from?.pathname) {
    return home
  }

  if (from.pathname === '/login' || from.pathname === '/register') {
    return home
  }

  return `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
}

export default function GuestOnly() {
  const { estaAutenticado, rol } = useAuth()
  const location = useLocation()
  const home = getHomeForRole(rol)

  if (estaAutenticado && home !== '/') {
    return <Navigate to={getDestination(location.state?.from, home)} replace />
  }

  return <Outlet />
}

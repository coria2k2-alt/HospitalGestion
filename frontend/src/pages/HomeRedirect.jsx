import { Navigate } from 'react-router'
import { getHomeForRole, useAuth } from '../context/AuthContext.js'

export default function HomeRedirect() {
  const { rol } = useAuth()
  const home = getHomeForRole(rol)

  return <Navigate to={home === '/' ? '/login' : home} replace />
}

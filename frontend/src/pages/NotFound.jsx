import { Link } from 'react-router'
import { getHomeForRole, useAuth } from '../context/AuthContext.js'

export default function NotFound() {
  const { estaAutenticado, rol } = useAuth()
  const home = estaAutenticado ? getHomeForRole(rol) : '/login'
  const destination = home === '/' ? '/login' : home

  return (
    <main className="auth-shell">
      <section className="auth-card">
        <p className="auth-eyebrow">Error 404</p>
        <h1>Página no encontrada</h1>
        <p className="auth-subtitle">
          La ruta que buscás no existe o ya no está disponible.
        </p>
        <Link className="auth-link" to={destination}>
          Volver al inicio
        </Link>
      </section>
    </main>
  )
}

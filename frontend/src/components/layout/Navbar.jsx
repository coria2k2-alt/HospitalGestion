import { Link } from 'react-router'
import { useAuth } from '../../context/AuthContext.js'

export default function Navbar({ menuAbierto, onToggleMenu }) {
  const { usuario, rol, logout } = useAuth()
  const identificacion = usuario?.nombreCompleto || usuario?.email || 'Usuario'

  return (
    <header className="navbar">
      <div className="navbar-brand">
        <span className="navbar-brand-mark" aria-hidden="true">
          HG
        </span>
        <span className="navbar-brand-text">HospitalGestion</span>
      </div>

      <button
        type="button"
        className="navbar-toggle"
        aria-expanded={menuAbierto}
        aria-controls="sidebar-principal"
        onClick={onToggleMenu}
      >
        Menú
      </button>

      <div className="navbar-actions">
        <Link
          className="navbar-user"
          to="/perfil"
          title="Ver mi perfil"
        >
          {identificacion}
        </Link>
        <span className="role-badge">{rol || 'Sin rol'}</span>
        <button type="button" className="navbar-logout" onClick={logout}>
          Cerrar sesión
        </button>
      </div>
    </header>
  )
}

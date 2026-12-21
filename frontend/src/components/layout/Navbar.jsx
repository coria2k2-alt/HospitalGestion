import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import { useAuth } from '../../context/AuthContext.js'
import NavDropdown from './NavDropdown.jsx'
import QuickSearch from './QuickSearch.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import {
  getAccesosRapidos,
  getSeccionesNavegacion,
} from './navigation.js'

export default function Navbar({ menuAbierto, onToggleMenu }) {
  const { usuario, rol, logout } = useAuth()
  const [seccionAbiertaId, setSeccionAbiertaId] = useState(null)
  const identificacion = usuario?.nombreCompleto || usuario?.email || 'Usuario'
  const secciones = getSeccionesNavegacion(rol)
  const accesosRapidos = getAccesosRapidos(rol)

  function toggleSeccion(id) {
    setSeccionAbiertaId((actual) => (actual === id ? null : id))
  }

  function cerrarSecciones() {
    setSeccionAbiertaId(null)
  }

  function handleToggleMenu() {
    cerrarSecciones()
    onToggleMenu()
  }

  return (
    <header className="navbar">
      <Link className="navbar-brand" to="/" title="Ir al inicio">
        <span className="navbar-brand-mark" aria-hidden="true">
          HG
        </span>
        <span className="navbar-brand-text">HospitalGestion</span>
      </Link>

      {secciones.length > 0 && (
        <nav className="header-nav" aria-label="Secciones principales">
          {secciones.map((seccion) => (
            <NavDropdown
              key={seccion.id}
              seccion={seccion}
              abierto={seccionAbiertaId === seccion.id}
              onToggle={() => toggleSeccion(seccion.id)}
              onClose={cerrarSecciones}
              onNavigate={cerrarSecciones}
            />
          ))}
        </nav>
      )}

      <div className="header-search-slot">
        <QuickSearch rol={rol} onNavigate={cerrarSecciones} />
      </div>

      {accesosRapidos.length > 0 && (
        <nav className="header-quick" aria-label="Accesos rápidos">
          {accesosRapidos.map((acceso) => (
            <NavLink
              key={acceso.to}
              to={acceso.to}
              end={acceso.end ?? true}
              className={({ isActive }) =>
                `header-quick-link${isActive ? ' is-active' : ''}`
              }
              onClick={cerrarSecciones}
            >
              {acceso.label}
            </NavLink>
          ))}
        </nav>
      )}

      <button
        type="button"
        className="navbar-toggle"
        aria-expanded={menuAbierto}
        aria-controls="sidebar-principal"
        onClick={handleToggleMenu}
      >
        Menú
      </button>

      <div className="navbar-actions">
        <ThemeToggle className="theme-toggle--header" />
        <Link className="navbar-user" to="/perfil" title="Ver mi perfil">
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

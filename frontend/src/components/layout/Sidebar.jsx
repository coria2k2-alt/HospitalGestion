import { NavLink } from 'react-router'
import { useAuth } from '../../context/AuthContext.js'
import QuickSearch from './QuickSearch.jsx'
import ThemeToggle from '../ui/ThemeToggle.jsx'
import {
  FUTURE_ITEM_LABEL,
  getAccesosRapidos,
  getSeccionesNavegacion,
} from './navigation.js'

export default function Sidebar({ abierto, onClose, onNavigate }) {
  const { rol } = useAuth()
  const secciones = getSeccionesNavegacion(rol)
  const accesosRapidos = getAccesosRapidos(rol)

  return (
    <aside
      id="sidebar-principal"
      className={`sidebar${abierto ? ' is-open' : ''}`}
    >
      <div className="sidebar-header">
        <span className="sidebar-title">Menú</span>
        <ThemeToggle className="theme-toggle--sidebar" />
        <button
          type="button"
          className="sidebar-close"
          aria-label="Cerrar menú"
          onClick={onClose}
        >
          Cerrar
        </button>
      </div>

      <div className="sidebar-search">
        <QuickSearch rol={rol} onNavigate={onNavigate} />
      </div>

      {accesosRapidos.length > 0 && (
        <div className="sidebar-quick">
          <p className="sidebar-quick-title">Accesos rápidos</p>
          <div className="sidebar-quick-list">
            {accesosRapidos.map((acceso) => (
              <NavLink
                key={acceso.to}
                to={acceso.to}
                end={acceso.end ?? true}
                className={({ isActive }) =>
                  `header-quick-link${isActive ? ' is-active' : ''}`
                }
                onClick={onNavigate}
              >
                {acceso.label}
              </NavLink>
            ))}
          </div>
        </div>
      )}

      <nav aria-label="Navegación principal">
        {secciones.map((seccion) => (
          <div className="sidebar-section" key={seccion.id}>
            <p className="sidebar-section-title">{seccion.label}</p>
            <ul className="sidebar-list">
              {seccion.items.map((item) => (
                <li key={item.label}>
                  {item.disabled ? (
                    <span
                      className="sidebar-link is-disabled"
                      aria-disabled="true"
                    >
                      <span>{item.label}</span>
                      <span className="sidebar-badge">
                        {FUTURE_ITEM_LABEL}
                      </span>
                    </span>
                  ) : (
                    <NavLink
                      to={item.to}
                      end={item.end ?? true}
                      className={({ isActive }) =>
                        `sidebar-link${isActive ? ' is-active' : ''}`
                      }
                      onClick={onNavigate}
                    >
                      {item.label}
                    </NavLink>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  )
}

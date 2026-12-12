import { NavLink } from 'react-router'
import { useAuth } from '../../context/AuthContext.js'
import {
  FUTURE_ITEM_LABEL,
  getNavigationForRole,
} from './navigation.js'

export default function Sidebar({ abierto, onClose, onNavigate }) {
  const { rol } = useAuth()
  const items = getNavigationForRole(rol)

  return (
    <aside
      id="sidebar-principal"
      className={`sidebar${abierto ? ' is-open' : ''}`}
    >
      <div className="sidebar-header">
        <span className="sidebar-title">Menú</span>
        <button
          type="button"
          className="sidebar-close"
          aria-label="Cerrar menú"
          onClick={onClose}
        >
          Cerrar
        </button>
      </div>

      <nav aria-label="Navegación principal">
        <ul className="sidebar-list">
          {items.map((item) => (
            <li key={item.label}>
              {item.disabled ? (
                <span className="sidebar-link is-disabled" aria-disabled="true">
                  <span>{item.label}</span>
                  <span className="sidebar-badge">{FUTURE_ITEM_LABEL}</span>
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
      </nav>
    </aside>
  )
}

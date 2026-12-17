import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router'
import { useDismissible } from '../../hooks/useDismissible.js'
import { esItemActivo, FUTURE_ITEM_LABEL } from './navigation.js'

export default function NavDropdown({
  seccion,
  abierto,
  onToggle,
  onClose,
  onNavigate,
}) {
  const location = useLocation()
  const triggerRef = useRef(null)
  const panelRef = useRef(null)
  const focusAlAbrirRef = useRef(null)
  const panelId = `nav-panel-${seccion.id}`
  const containerRef = useDismissible(abierto, onClose)
  const seccionActiva = seccion.items.some((item) =>
    esItemActivo(location.pathname, item),
  )

  useEffect(() => {
    if (abierto && focusAlAbrirRef.current) {
      const links = panelRef.current
        ? Array.from(panelRef.current.querySelectorAll('a[href]'))
        : []
      const objetivo =
        focusAlAbrirRef.current === 'last'
          ? links[links.length - 1]
          : links[0]
      objetivo?.focus()
      focusAlAbrirRef.current = null
    }
  }, [abierto])

  function getLinks() {
    if (!panelRef.current) {
      return []
    }

    return Array.from(panelRef.current.querySelectorAll('a[href]'))
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      if (!abierto) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      onClose()
      triggerRef.current?.focus()
      return
    }

    const enPanel = panelRef.current?.contains(event.target)
    const links = getLinks()

    if (event.key === 'ArrowDown') {
      event.preventDefault()

      if (!enPanel) {
        if (!abierto) {
          focusAlAbrirRef.current = 'first'
          onToggle()
          return
        }

        links[0]?.focus()
        return
      }

      if (links.length === 0) {
        return
      }

      const actual = links.indexOf(document.activeElement)
      const siguiente = actual < 0 ? 0 : (actual + 1) % links.length
      links[siguiente].focus()
      return
    }

    if (event.key === 'ArrowUp') {
      event.preventDefault()

      if (!enPanel) {
        if (!abierto) {
          focusAlAbrirRef.current = 'last'
          onToggle()
          return
        }

        links[links.length - 1]?.focus()
        return
      }

      if (links.length === 0) {
        return
      }

      const actual = links.indexOf(document.activeElement)
      const anterior = actual <= 0 ? links.length - 1 : actual - 1
      links[anterior].focus()
      return
    }

    if (!enPanel || links.length === 0) {
      return
    }

    if (event.key === 'Home') {
      event.preventDefault()
      links[0].focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      links[links.length - 1].focus()
    }
  }

  function handleBlur(event) {
    if (!abierto) {
      return
    }

    const siguienteFoco = event.relatedTarget
    if (
      siguienteFoco &&
      !containerRef.current?.contains(siguienteFoco)
    ) {
      onClose()
    }
  }

  function handleNavigate() {
    onNavigate?.()
    onClose()
  }

  return (
    <div
      ref={containerRef}
      className="nav-dropdown"
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`header-nav-trigger${abierto ? ' is-open' : ''}${
          seccionActiva ? ' is-active' : ''
        }`}
        aria-expanded={abierto}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span>{seccion.label}</span>
        <span className="header-nav-caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {abierto && (
        <div id={panelId} ref={panelRef} className="header-nav-panel">
          <ul className="header-nav-list">
            {seccion.items.map((item) => (
              <li key={item.label}>
                {item.disabled ? (
                  <span
                    className="header-nav-item is-disabled"
                    aria-disabled="true"
                  >
                    <span>{item.label}</span>
                    <span className="header-nav-badge">
                      {FUTURE_ITEM_LABEL}
                    </span>
                  </span>
                ) : (
                  <NavLink
                    to={item.to}
                    end={item.end ?? true}
                    className={({ isActive }) =>
                      `header-nav-item${isActive ? ' is-active' : ''}`
                    }
                    onClick={handleNavigate}
                  >
                    {item.label}
                  </NavLink>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

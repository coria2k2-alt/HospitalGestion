import { useEffect, useState } from 'react'
import { Outlet } from 'react-router'
import Navbar from './Navbar.jsx'
import Sidebar from './Sidebar.jsx'
import HospitalWidgets from '../widgets/HospitalWidgets.jsx'

export default function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  function cerrarMenu() {
    setMenuAbierto(false)
  }

  useEffect(() => {
    if (!menuAbierto) {
      return undefined
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuAbierto(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuAbierto])

  return (
    <div className="layout">
      <a className="skip-link" href="#contenido-principal">
        Saltar al contenido
      </a>

      <Navbar
        menuAbierto={menuAbierto}
        onToggleMenu={() => setMenuAbierto((actual) => !actual)}
      />

      <div className="layout-body">
        <Sidebar
          abierto={menuAbierto}
          onClose={cerrarMenu}
          onNavigate={cerrarMenu}
        />

        {menuAbierto && (
          <button
            type="button"
            className="layout-overlay"
            aria-label="Cerrar menú"
            onClick={cerrarMenu}
          />
        )}

        <main id="contenido-principal" className="layout-content">
          <Outlet />
        </main>
      </div>

      <HospitalWidgets />
    </div>
  )
}

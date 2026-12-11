import { useState } from 'react'
import { Outlet } from 'react-router'
import Navbar from './Navbar.jsx'
import Sidebar from './Sidebar.jsx'

export default function AppLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  function cerrarMenu() {
    setMenuAbierto(false)
  }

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
    </div>
  )
}

import { getHomeForRole, useAuth } from '../context/AuthContext.js'

const ROLE_DESCRIPTION = {
  Administrador:
    'Gestión de usuarios, roles, médicos, especialidades, consultorios y agendas.',
  Medico:
    'Consulta de agenda, atención médica, historia clínica y recetas.',
  Paciente:
    'Reserva y cancelación de turnos, historial clínico y recetas.',
}

export default function RoleLanding() {
  const { usuario, rol, logout } = useAuth()
  const nombre = usuario?.nombreCompleto || usuario?.email || 'usuario'
  const home = getHomeForRole(rol)

  return (
    <main className="app-shell">
      <section className="app-card role-landing">
        <p className="app-eyebrow">Sesión iniciada</p>
        <h1>Hola, {nombre}</h1>
        <p className="role-badge">{rol || 'Sin rol'}</p>
        <p>{ROLE_DESCRIPTION[rol] || 'No se reconoció el rol de la sesión.'}</p>
        <p className="role-note">
          Tu panel estará disponible en <code>{home}</code> con el layout y las
          rutas protegidas de la Tarea #11.
        </p>
        <button className="auth-submit" type="button" onClick={logout}>
          Cerrar sesión
        </button>
      </section>
    </main>
  )
}

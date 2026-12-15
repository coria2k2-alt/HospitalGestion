import { ROLES } from '../../context/AuthContext.js'

const NAV_ITEMS = {
  [ROLES.ADMINISTRADOR]: [
    { label: 'Inicio', to: '/admin' },
    { label: 'Usuarios', to: '/admin/usuarios', end: false },
    { label: 'Médicos', disabled: true },
    { label: 'Especialidades', disabled: true },
    { label: 'Consultorios', disabled: true },
    { label: 'Agendas', disabled: true },
  ],
  [ROLES.MEDICO]: [
    { label: 'Inicio', to: '/medico' },
    { label: 'Agenda', disabled: true },
    { label: 'Atenciones', to: '/medico/atenciones', end: false },
    { label: 'Historia clínica', disabled: true },
    { label: 'Recetas', disabled: true },
  ],
  [ROLES.PACIENTE]: [
    { label: 'Inicio', to: '/paciente' },
    { label: 'Turnos', to: '/paciente/turnos' },
    { label: 'Historial', to: '/paciente/historial' },
    { label: 'Recetas', to: '/paciente/recetas' },
  ],
}

export const FUTURE_ITEM_LABEL = 'Próximamente'

const PERFIL_ITEM = { label: 'Mi perfil', to: '/perfil' }

export function getNavigationForRole(rol) {
  return [...(NAV_ITEMS[rol] ?? []), PERFIL_ITEM]
}

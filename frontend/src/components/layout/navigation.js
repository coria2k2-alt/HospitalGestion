import { ROLES } from '../../context/AuthContext.js'

export const FUTURE_ITEM_LABEL = 'Próximamente'

const SECCIONES_POR_ROL = {
  [ROLES.ADMINISTRADOR]: [
    {
      id: 'inicio',
      label: 'Inicio',
      items: [
        {
          label: 'Panel de administración',
          to: '/admin',
          keywords: ['inicio', 'home', 'panel', 'administracion'],
        },
      ],
    },
    {
      id: 'gestion',
      label: 'Gestión',
      items: [
        {
          label: 'Usuarios',
          to: '/admin/usuarios',
          end: false,
          keywords: [
            'usuarios',
            'pacientes',
            'medicos',
            'administradores',
            'listado',
            'buscar',
          ],
        },
        {
          label: 'Nuevo usuario',
          to: '/admin/usuarios/nuevo',
          keywords: [
            'alta',
            'crear',
            'usuario',
            'nuevo',
            'medico',
            'administrador',
          ],
        },
        {
          label: 'Médicos',
          to: '/admin/medicos',
          keywords: [
            'medicos',
            'profesionales',
            'matricula',
            'especialidades',
            'equipo medico',
          ],
        },
        {
          label: 'Especialidades',
          to: '/admin/especialidades',
          keywords: [
            'especialidades',
            'equipos',
            'catalogo',
            'duracion',
            'profesionales',
          ],
        },
        {
          label: 'Consultorios',
          to: '/admin/consultorios',
          keywords: [
            'consultorios',
            'espacios',
            'ubicaciones',
            'catalogo',
            'demo',
          ],
        },
        {
          label: 'Agendas',
          to: '/admin/agendas',
          keywords: [
            'agendas',
            'disponibilidad',
            'horarios',
            'franjas',
            'turnos',
            'medicos',
          ],
        },
      ],
    },
    {
      id: 'cuenta',
      label: 'Mi cuenta',
      items: [
        {
          label: 'Mi perfil',
          to: '/perfil',
          keywords: ['perfil', 'cuenta', 'datos', 'email'],
        },
      ],
    },
  ],
  [ROLES.MEDICO]: [
    {
      id: 'inicio',
      label: 'Inicio',
      items: [
        {
          label: 'Panel médico',
          to: '/medico',
          keywords: ['inicio', 'home', 'panel', 'medico'],
        },
      ],
    },
    {
      id: 'atencion',
      label: 'Atención',
      items: [
        {
          label: 'Atenciones',
          to: '/medico/atenciones',
          end: false,
          keywords: ['atenciones', 'turnos', 'pacientes', 'atender'],
        },
        {
          label: 'Agenda',
          to: '/medico/agenda',
          keywords: [
            'agenda',
            'turnos',
            'horarios',
            'disponibilidad',
            'franjas',
          ],
        },
        {
          label: 'Historia clínica',
          to: '/medico/historia-clinica',
          keywords: ['historia', 'clinica', 'evolucion', 'pacientes'],
        },
        {
          label: 'Recetas',
          to: '/medico/recetas',
          keywords: [
            'recetas',
            'medicamentos',
            'emitir',
            'historial',
          ],
        },
        {
          label: 'Equipos y especialidades',
          to: '/especialidades',
          keywords: [
            'equipos',
            'especialidades',
            'catalogo',
            'profesionales',
            'informacion',
          ],
        },
      ],
    },
    {
      id: 'cuenta',
      label: 'Mi cuenta',
      items: [
        {
          label: 'Mi perfil',
          to: '/perfil',
          keywords: ['perfil', 'cuenta', 'datos', 'matricula'],
        },
      ],
    },
  ],
  [ROLES.PACIENTE]: [
    {
      id: 'inicio',
      label: 'Inicio',
      items: [
        {
          label: 'Panel del paciente',
          to: '/paciente',
          keywords: ['inicio', 'home', 'panel', 'paciente'],
        },
      ],
    },
    {
      id: 'turnos',
      label: 'Mis turnos',
      items: [
        {
          label: 'Turnos',
          to: '/paciente/turnos',
          keywords: ['turnos', 'reservas', 'citas', 'consultar'],
        },
        {
          label: 'Solicitar turno',
          to: '/paciente/turnos/nuevo',
          keywords: ['reservar', 'nuevo', 'turno', 'solicitar'],
        },
      ],
    },
    {
      id: 'salud',
      label: 'Mi salud',
      items: [
        {
          label: 'Historial',
          to: '/paciente/historial',
          keywords: ['historial', 'historia', 'clinica', 'atenciones'],
        },
        {
          label: 'Recetas',
          to: '/paciente/recetas',
          keywords: ['recetas', 'medicamentos'],
        },
        {
          label: 'Equipos y especialidades',
          to: '/especialidades',
          keywords: [
            'equipos',
            'especialidades',
            'catalogo',
            'profesionales',
            'informacion',
          ],
        },
      ],
    },
    {
      id: 'cuenta',
      label: 'Mi cuenta',
      items: [
        {
          label: 'Mi perfil',
          to: '/perfil',
          keywords: ['perfil', 'cuenta', 'datos', 'obra social'],
        },
      ],
    },
  ],
}

const ACCESOS_RAPIDOS = {
  [ROLES.ADMINISTRADOR]: [
    {
      label: 'Usuarios',
      to: '/admin/usuarios',
      end: false,
      keywords: ['usuarios'],
    },
    {
      label: 'Nuevo usuario',
      to: '/admin/usuarios/nuevo',
      keywords: ['nuevo', 'usuario', 'alta'],
    },
  ],
  [ROLES.MEDICO]: [
    {
      label: 'Atenciones',
      to: '/medico/atenciones',
      end: false,
      keywords: ['atenciones'],
    },
    {
      label: 'Recetas',
      to: '/medico/recetas',
      keywords: ['recetas'],
    },
    {
      label: 'Agenda',
      to: '/medico/agenda',
      keywords: ['agenda'],
    },
    {
      label: 'Mi perfil',
      to: '/perfil',
      keywords: ['perfil'],
    },
  ],
  [ROLES.PACIENTE]: [
    {
      label: 'Turnos',
      to: '/paciente/turnos',
      keywords: ['turnos'],
    },
    {
      label: 'Historial',
      to: '/paciente/historial',
      keywords: ['historial'],
    },
    {
      label: 'Recetas',
      to: '/paciente/recetas',
      keywords: ['recetas'],
    },
  ],
}

export function getSeccionesNavegacion(rol) {
  return SECCIONES_POR_ROL[rol] ?? []
}

export function getNavigationForRole(rol) {
  return getSeccionesNavegacion(rol).flatMap((seccion) => seccion.items)
}

export function getAccesosRapidos(rol) {
  return ACCESOS_RAPIDOS[rol] ?? []
}

export function esItemActivo(pathname, item) {
  if (!item?.to) {
    return false
  }

  if (item.end === false) {
    return pathname === item.to || pathname.startsWith(`${item.to}/`)
  }

  return pathname === item.to
}

export function getIndiceBusqueda(rol) {
  return getSeccionesNavegacion(rol).flatMap((seccion) =>
    seccion.items
      .filter((item) => item.to && !item.disabled)
      .map((item) => ({
        label: item.label,
        section: seccion.label,
        to: item.to,
        keywords: item.keywords ?? [],
      })),
  )
}

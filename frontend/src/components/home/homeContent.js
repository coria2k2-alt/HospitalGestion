import { ROLES } from '../../context/AuthContext.js'
import { FUTURE_ITEM_LABEL } from '../layout/navigation.js'

export { FUTURE_ITEM_LABEL }

export const HOSPITAL = {
  nombre: 'Hospital General del Centro',
  descripcion:
    'Un hospital orientado a la atención integral, la docencia y el cuidado cercano de la comunidad.',
}

export const HERO_POR_ROL = {
  [ROLES.ADMINISTRADOR]: {
    eyebrow: 'Portal de administración',
    subtitle:
      'Centralizá la gestión de usuarios, profesionales y la operación diaria del hospital.',
    cta: {
      label: 'Gestionar usuarios',
      to: '/admin/usuarios',
    },
    secondary: {
      label: 'Nuevo usuario',
      to: '/admin/usuarios/nuevo',
    },
  },
  [ROLES.MEDICO]: {
    eyebrow: 'Portal médico',
    subtitle:
      'Accedé a tus atenciones y a la información clínica de tus pacientes en un solo lugar.',
    cta: {
      label: 'Ver atenciones',
      to: '/medico/atenciones',
    },
    secondary: {
      label: 'Mi perfil',
      to: '/perfil',
    },
  },
  [ROLES.PACIENTE]: {
    eyebrow: 'Portal del paciente',
    subtitle:
      'Gestioná tus turnos y consultá tu historial y recetas de forma simple y segura.',
    cta: {
      label: 'Ver mis turnos',
      to: '/paciente/turnos',
    },
    secondary: {
      label: 'Mi perfil',
      to: '/perfil',
    },
  },
}

export const ESTADISTICAS_POR_ROL = {
  [ROLES.ADMINISTRADOR]: {
    eyebrow: 'Estadísticas institucionales',
    title: 'Indicadores del hospital',
    subtitle:
      'Un panorama rápido de usuarios y especialidades registradas en el sistema.',
  },
  [ROLES.MEDICO]: {
    eyebrow: 'Estadísticas',
    title: 'Tu actividad profesional',
    subtitle:
      'Resumen de tus turnos, atenciones, recetas y disponibilidad horaria.',
  },
  [ROLES.PACIENTE]: {
    eyebrow: 'Estadísticas',
    title: 'Tu actividad en el hospital',
    subtitle:
      'Resumen de tus turnos, atenciones, recetas e historia clínica.',
  },
}

export const ACCIONES_POR_ROL = {
  [ROLES.ADMINISTRADOR]: [
    {
      id: 'usuarios',
      title: 'Usuarios',
      description:
        'Listado por rol y estado, alta de administradores y médicos, edición y activación.',
      to: '/admin/usuarios',
      linkLabel: 'Gestionar usuarios',
    },
    {
      id: 'nuevo-usuario',
      title: 'Nuevo usuario',
      description:
        'Alta de administradores y médicos con sus datos de perfil y credenciales de acceso.',
      to: '/admin/usuarios/nuevo',
      linkLabel: 'Crear usuario',
    },
    {
      id: 'medicos',
      title: 'Médicos',
      description:
        'Listado de profesionales, matrícula, estado y especialidades con agenda activa.',
      to: '/admin/medicos',
      linkLabel: 'Ver médicos',
    },
    {
      id: 'especialidades',
      title: 'Especialidades',
      description:
        'Alta, edición, duración de turnos y activación de las especialidades del hospital.',
      to: '/admin/especialidades',
      linkLabel: 'Gestionar especialidades',
    },
    {
      id: 'consultorios',
      title: 'Consultorios',
      description:
        'Catálogo de demostración de espacios y ubicaciones; todavía no se persiste en el backend.',
      to: '/admin/consultorios',
      linkLabel: 'Ver catálogo demo',
    },
    {
      id: 'agendas',
      title: 'Agendas',
      description:
        'Disponibilidad horaria semanal de cada médico por especialidad, con alta, edición y activación.',
      to: '/admin/agendas',
      linkLabel: 'Gestionar agendas',
    },
    {
      id: 'perfil',
      title: 'Mi perfil',
      description:
        'Consultá y actualizá tus datos personales y la información de tu cuenta.',
      to: '/perfil',
      linkLabel: 'Editar mi perfil',
    },
  ],
  [ROLES.MEDICO]: [
    {
      id: 'atenciones',
      title: 'Atenciones',
      description:
        'Registro de la atención médica, evolución clínica y emisión de recetas.',
      to: '/medico/atenciones',
      linkLabel: 'Ir a atenciones',
    },
    {
      id: 'perfil',
      title: 'Mi perfil',
      description:
        'Consultá y actualizá tu matrícula, teléfono de contacto y datos de cuenta.',
      to: '/perfil',
      linkLabel: 'Editar mi perfil',
    },
    {
      id: 'agenda',
      title: 'Agenda',
      description:
        'Consulta de turnos asignados, gestión de franjas horarias y actualización de estados.',
      to: '/medico/agenda',
      linkLabel: 'Ver agenda',
    },
    {
      id: 'historia-clinica',
      title: 'Historia clínica',
      description:
        'Consulta de antecedentes y evolución clínica de pacientes vinculados.',
      to: '/medico/historia-clinica',
      linkLabel: 'Ver historia clínica',
    },
    {
      id: 'recetas',
      title: 'Recetas',
      description:
        'Emisión de recetas desde tus atenciones y consulta del historial con filtros por paciente y fecha.',
      to: '/medico/recetas',
      linkLabel: 'Gestionar recetas',
    },
    {
      id: 'especialidades',
      title: 'Equipos y especialidades',
      description:
        'Catálogo de especialidades del hospital y duración estimada de los turnos.',
      to: '/especialidades',
      linkLabel: 'Ver especialidades',
    },
  ],
  [ROLES.PACIENTE]: [
    {
      id: 'turnos',
      title: 'Turnos',
      description:
        'Reserva, consulta y cancelación de turnos con los médicos disponibles.',
      to: '/paciente/turnos',
      linkLabel: 'Ir a turnos',
    },
    {
      id: 'historial',
      title: 'Historial',
      description:
        'Consulta de la historia clínica y las atenciones recibidas.',
      to: '/paciente/historial',
      linkLabel: 'Ver historial',
    },
    {
      id: 'recetas',
      title: 'Recetas',
      description: 'Consulta de las recetas emitidas por los médicos.',
      to: '/paciente/recetas',
      linkLabel: 'Ver recetas',
    },
    {
      id: 'perfil',
      title: 'Mi perfil',
      description:
        'Consultá y actualizá tus datos personales, obra social y teléfono.',
      to: '/perfil',
      linkLabel: 'Editar mi perfil',
    },
    {
      id: 'especialidades',
      title: 'Equipos y especialidades',
      description:
        'Conocé las especialidades disponibles y consultá información antes de solicitar tu turno.',
      to: '/especialidades',
      linkLabel: 'Ver especialidades',
    },
  ],
}

export const INFO_INSTITUCIONAL = [
  {
    id: 'bienvenida',
    title: 'Bienvenida',
    description:
      'El Hospital General del Centro acompaña a cada paciente y a su familia con una atención humana, segura y de calidad. Este portal reúne los accesos principales para gestionar turnos, consultas y documentación clínica.',
  },
  {
    id: 'autoridades',
    title: 'Autoridades',
    description: 'Equipo de conducción institucional:',
    items: [
      'Dirección Médica',
      'Dirección Administrativa',
      'Coordinación de Enfermería',
      'Comité de Calidad y Seguridad del Paciente',
    ],
  },
  {
    id: 'guia-pacientes',
    title: 'Guía para pacientes',
    description: 'Recomendaciones para una atención ágil:',
    items: [
      'Solicitá tus turnos desde el portal o por teléfono.',
      'Presentate 15 minutos antes con DNI y credencial de obra social.',
      'Si no podés asistir, cancelá el turno con anticipación.',
      'Ante una urgencia, acercate a la guardia o llamá al número de contacto.',
    ],
  },
  {
    id: 'guardia-contacto',
    title: 'Guardia y contacto',
    description: 'Atención telefónica y presencial:',
    items: [
      'Guardia médica 24 horas: (011) 5555-0100',
      'Consultas administrativas: (011) 5555-0110',
      'Av. de la Salud 1450, Ciudad',
      'contacto@hospitalgeneral.gob.ar',
    ],
  },
]

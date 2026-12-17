import { ROLES } from '../context/AuthContext.js'
import { listarAtencionesPorMedico, listarAtencionesPorPaciente } from './atencionesService.js'
import { obtenerDisponibilidadesPorMedico } from './disponibilidadesService.js'
import { obtenerEspecialidades } from './especialidadesService.js'
import { listarHistoriaPorPaciente } from './historiaClinicaService.js'
import { listarRecetasPorMedico, listarRecetasPorPaciente } from './recetasService.js'
import {
  ESTADO_TURNO,
  normalizarEstadoTurno,
  obtenerTurnosPorMedico,
  obtenerTurnosPorPaciente,
} from './turnosService.js'
import { listarUsuarios } from './usuariosService.js'

export const DETALLE_NO_DISPONIBLE = 'No disponible temporalmente'
export const DETALLE_SIN_RESUMEN_GLOBAL = 'Sin resumen global disponible'

function crearMetrica(id, etiqueta, valor, detalle = '') {
  return {
    id,
    etiqueta,
    valor,
    detalle,
    disponible: valor !== null && valor !== undefined,
  }
}

function crearMetricaNoDisponible(
  id,
  etiqueta,
  detalle = DETALLE_NO_DISPONIBLE,
) {
  return {
    id,
    etiqueta,
    valor: null,
    detalle,
    disponible: false,
  }
}

export function contarUsuarios(usuarios) {
  const lista = Array.isArray(usuarios) ? usuarios : []

  return lista.reduce(
    (acumulado, usuario) => {
      acumulado.total += 1

      if (String(usuario?.estado ?? '').toLowerCase() === 'activo') {
        acumulado.activos += 1
      }

      const rol = String(usuario?.rolNombre ?? '').toLowerCase()

      if (rol === 'medico') {
        acumulado.medicos += 1
      } else if (rol === 'paciente') {
        acumulado.pacientes += 1
      } else if (rol === 'administrador') {
        acumulado.administradores += 1
      }

      return acumulado
    },
    { total: 0, activos: 0, medicos: 0, pacientes: 0, administradores: 0 },
  )
}

export function contarTurnos(turnos) {
  const lista = Array.isArray(turnos) ? turnos : []

  return lista.reduce(
    (acumulado, turno) => {
      acumulado.total += 1

      const estado = normalizarEstadoTurno(turno?.estado)

      if (
        estado === ESTADO_TURNO.RESERVADO ||
        estado === ESTADO_TURNO.CONFIRMADO
      ) {
        acumulado.activos += 1
      } else if (estado === ESTADO_TURNO.ATENDIDO) {
        acumulado.atendidos += 1
      }

      return acumulado
    },
    { total: 0, activos: 0, atendidos: 0 },
  )
}

export function contarEspecialidadesActivas(especialidades) {
  const lista = Array.isArray(especialidades) ? especialidades : []
  return lista.filter((especialidad) => especialidad?.activa === true).length
}

export function contarDisponibilidadesActivas(disponibilidades) {
  const lista = Array.isArray(disponibilidades) ? disponibilidades : []
  return lista.filter((disponibilidad) => disponibilidad?.activa === true)
    .length
}

function contarLista(data) {
  return Array.isArray(data) ? data.length : 0
}

async function obtenerEstadisticasAdmin({ signal } = {}) {
  const [usuariosResultado, especialidadesResultado] = await Promise.allSettled(
    [
      listarUsuarios({}, { signal }),
      obtenerEspecialidades({ soloActivas: true, signal }),
    ],
  )

  let huboFallo = false
  const metricas = []

  if (usuariosResultado.status === 'fulfilled') {
    const conteo = contarUsuarios(usuariosResultado.value)

    metricas.push(
      crearMetrica(
        'usuarios-total',
        'Usuarios registrados',
        conteo.total,
        `${conteo.activos} activos`,
      ),
      crearMetrica(
        'usuarios-medicos',
        'Médicos',
        conteo.medicos,
        'Usuarios con rol Médico',
      ),
      crearMetrica(
        'usuarios-pacientes',
        'Pacientes',
        conteo.pacientes,
        'Usuarios con rol Paciente',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible('usuarios-total', 'Usuarios registrados'),
      crearMetricaNoDisponible('usuarios-medicos', 'Médicos'),
      crearMetricaNoDisponible('usuarios-pacientes', 'Pacientes'),
    )
  }

  if (especialidadesResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'especialidades-activas',
        'Especialidades activas',
        contarEspecialidadesActivas(especialidadesResultado.value),
        'Especialidades habilitadas',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible(
        'especialidades-activas',
        'Especialidades activas',
      ),
    )
  }

  metricas.push(
    crearMetricaNoDisponible(
      'turnos-global',
      'Turnos del hospital',
      DETALLE_SIN_RESUMEN_GLOBAL,
    ),
  )

  return { metricas, huboFallo }
}

async function obtenerEstadisticasMedico(medicoId, { signal } = {}) {
  if (!medicoId) {
    return {
      metricas: [
        crearMetricaNoDisponible('turnos-activos', 'Turnos activos'),
        crearMetricaNoDisponible('turnos-atendidos', 'Turnos atendidos'),
        crearMetricaNoDisponible('atenciones', 'Atenciones'),
        crearMetricaNoDisponible('recetas', 'Recetas emitidas'),
        crearMetricaNoDisponible('franjas-activas', 'Franjas activas'),
      ],
      huboFallo: true,
    }
  }

  const [turnosResultado, atencionesResultado, recetasResultado, franjasResultado] =
    await Promise.allSettled([
      obtenerTurnosPorMedico(medicoId, { signal }),
      listarAtencionesPorMedico(medicoId, { signal }),
      listarRecetasPorMedico(medicoId, { signal }),
      obtenerDisponibilidadesPorMedico(medicoId, {
        soloActivas: true,
        signal,
      }),
    ])

  let huboFallo = false
  const metricas = []

  if (turnosResultado.status === 'fulfilled') {
    const conteo = contarTurnos(turnosResultado.value)

    metricas.push(
      crearMetrica(
        'turnos-activos',
        'Turnos activos',
        conteo.activos,
        'Reservados o confirmados',
      ),
      crearMetrica(
        'turnos-atendidos',
        'Turnos atendidos',
        conteo.atendidos,
        `${conteo.total} turnos en total`,
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible('turnos-activos', 'Turnos activos'),
      crearMetricaNoDisponible('turnos-atendidos', 'Turnos atendidos'),
    )
  }

  if (atencionesResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'atenciones',
        'Atenciones',
        contarLista(atencionesResultado.value),
        'Atenciones registradas',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(crearMetricaNoDisponible('atenciones', 'Atenciones'))
  }

  if (recetasResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'recetas',
        'Recetas emitidas',
        contarLista(recetasResultado.value),
        'Recetas médicas registradas',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible('recetas', 'Recetas emitidas'),
    )
  }

  if (franjasResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'franjas-activas',
        'Franjas activas',
        contarDisponibilidadesActivas(franjasResultado.value),
        'Horarios cargados en tu agenda',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible('franjas-activas', 'Franjas activas'),
    )
  }

  return { metricas, huboFallo }
}

async function obtenerEstadisticasPaciente(pacienteId, { signal } = {}) {
  if (!pacienteId) {
    return {
      metricas: [
        crearMetricaNoDisponible('turnos-activos', 'Turnos activos'),
        crearMetricaNoDisponible('atenciones', 'Atenciones'),
        crearMetricaNoDisponible('recetas', 'Recetas'),
        crearMetricaNoDisponible('historia-entradas', 'Entradas en tu historia'),
      ],
      huboFallo: true,
    }
  }

  const [turnosResultado, atencionesResultado, recetasResultado, historiaResultado] =
    await Promise.allSettled([
      obtenerTurnosPorPaciente(pacienteId, { signal }),
      listarAtencionesPorPaciente(pacienteId, { signal }),
      listarRecetasPorPaciente(pacienteId, { signal }),
      listarHistoriaPorPaciente(pacienteId, { signal }),
    ])

  let huboFallo = false
  const metricas = []

  if (turnosResultado.status === 'fulfilled') {
    const conteo = contarTurnos(turnosResultado.value)

    metricas.push(
      crearMetrica(
        'turnos-activos',
        'Turnos activos',
        conteo.activos,
        `${conteo.total} turnos registrados`,
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible('turnos-activos', 'Turnos activos'),
    )
  }

  if (atencionesResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'atenciones',
        'Atenciones',
        contarLista(atencionesResultado.value),
        'Atenciones médicas recibidas',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(crearMetricaNoDisponible('atenciones', 'Atenciones'))
  }

  if (recetasResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'recetas',
        'Recetas',
        contarLista(recetasResultado.value),
        'Recetas emitidas a tu nombre',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(crearMetricaNoDisponible('recetas', 'Recetas'))
  }

  if (historiaResultado.status === 'fulfilled') {
    metricas.push(
      crearMetrica(
        'historia-entradas',
        'Entradas en tu historia',
        contarLista(historiaResultado.value),
        'Registros de tu historia clínica',
      ),
    )
  } else {
    huboFallo = true
    metricas.push(
      crearMetricaNoDisponible(
        'historia-entradas',
        'Entradas en tu historia',
      ),
    )
  }

  return { metricas, huboFallo }
}

export async function obtenerEstadisticasHome(
  rol,
  { perfilId = null, signal } = {},
) {
  if (rol === ROLES.ADMINISTRADOR) {
    return obtenerEstadisticasAdmin({ signal })
  }

  if (rol === ROLES.MEDICO) {
    return obtenerEstadisticasMedico(perfilId, { signal })
  }

  if (rol === ROLES.PACIENTE) {
    return obtenerEstadisticasPaciente(perfilId, { signal })
  }

  return { metricas: [], huboFallo: false }
}

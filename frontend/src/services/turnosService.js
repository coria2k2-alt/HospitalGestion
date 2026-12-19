import {
  api,
  dedupeApiGet,
  invalidarGetEnVuelo,
} from './api.js'

export const MOTIVO_CONSULTA_MAX = 500
export const MOTIVO_CANCELACION_MAX = 500

export function getFechaLocalHoy() {
  const hoy = new Date()
  const mes = String(hoy.getMonth() + 1).padStart(2, '0')
  const dia = String(hoy.getDate()).padStart(2, '0')
  return `${hoy.getFullYear()}-${mes}-${dia}`
}

export function normalizarTurnoDisponible(disponible) {
  const medicoId = Number(disponible?.medicoId)
  const especialidadId = Number(disponible?.especialidadId)
  const fechaHoraInicio = String(disponible?.fechaHoraInicio ?? '').trim()

  if (
    !Number.isInteger(medicoId) ||
    medicoId <= 0 ||
    !Number.isInteger(especialidadId) ||
    especialidadId <= 0 ||
    !fechaHoraInicio
  ) {
    return null
  }

  return {
    medicoId,
    especialidadId,
    fechaHoraInicio,
    fechaHoraFin: String(disponible?.fechaHoraFin ?? '').trim(),
  }
}

export const ESTADO_TURNO = {
  RESERVADO: 'Reservado',
  CONFIRMADO: 'Confirmado',
  ATENDIDO: 'Atendido',
  CANCELADO: 'Cancelado',
  AUSENTE: 'Ausente',
}

const ESTADOS_TURNO_POR_ID = {
  1: ESTADO_TURNO.RESERVADO,
  2: ESTADO_TURNO.CONFIRMADO,
  3: ESTADO_TURNO.ATENDIDO,
  4: ESTADO_TURNO.CANCELADO,
  5: ESTADO_TURNO.AUSENTE,
}

export const ESTADOS_TURNO_INFO = [
  {
    id: ESTADO_TURNO.RESERVADO,
    nombre: 'Reservado',
    claseCss: 'clinica-badge--turno-reservado',
    descripcion: 'Turno solicitado, pendiente de confirmación.',
    esActivo: true,
    esFinal: false,
  },
  {
    id: ESTADO_TURNO.CONFIRMADO,
    nombre: 'Confirmado',
    claseCss: 'clinica-badge--turno-confirmado',
    descripcion: 'Turno confirmado por el médico.',
    esActivo: true,
    esFinal: false,
  },
  {
    id: ESTADO_TURNO.ATENDIDO,
    nombre: 'Atendido',
    claseCss: 'clinica-badge--turno-atendido',
    descripcion: 'El paciente fue atendido.',
    esActivo: false,
    esFinal: true,
  },
  {
    id: ESTADO_TURNO.CANCELADO,
    nombre: 'Cancelado',
    claseCss: 'clinica-badge--turno-cancelado',
    descripcion: 'El turno fue cancelado.',
    esActivo: false,
    esFinal: true,
  },
  {
    id: ESTADO_TURNO.AUSENTE,
    nombre: 'Ausente',
    claseCss: 'clinica-badge--turno-ausente',
    descripcion: 'El paciente no asistió al turno.',
    esActivo: false,
    esFinal: true,
  },
]

export function normalizarEstadoTurno(estado) {
  if (typeof estado === 'number') {
    return ESTADOS_TURNO_POR_ID[estado] ?? String(estado)
  }

  const textoOriginal = String(estado ?? '').trim()

  if (!textoOriginal) {
    return ''
  }

  if (/^\d+$/.test(textoOriginal)) {
    return ESTADOS_TURNO_POR_ID[Number(textoOriginal)] ?? textoOriginal
  }

  const texto = textoOriginal.toLowerCase()

  if (texto === 'reservado') return ESTADO_TURNO.RESERVADO
  if (texto === 'confirmado') return ESTADO_TURNO.CONFIRMADO
  if (texto === 'atendido') return ESTADO_TURNO.ATENDIDO
  if (texto === 'cancelado') return ESTADO_TURNO.CANCELADO
  if (texto === 'ausente') return ESTADO_TURNO.AUSENTE

  return textoOriginal
}

export function getEstadoTurnoInfo(estado) {
  const nombre = normalizarEstadoTurno(estado)
  const info = ESTADOS_TURNO_INFO.find((e) => e.id === nombre)

  return (
    info ?? {
      id: estado,
      nombre: nombre || 'Sin estado',
      claseCss: 'clinica-badge--neutral',
      descripcion: '',
      esActivo: false,
      esFinal: true,
    }
  )
}

export function esTurnoActivo(estado) {
  return Boolean(getEstadoTurnoInfo(estado).esActivo)
}

export function formatFechaHoraLocal(fechaHoraIso) {
  if (!fechaHoraIso) return ''
  const fecha = new Date(fechaHoraIso)
  if (isNaN(fecha.getTime())) return String(fechaHoraIso)
  return fecha.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function formatHoraLocal(fechaHoraIso) {
  if (!fechaHoraIso) return ''
  const fecha = new Date(fechaHoraIso)
  if (isNaN(fecha.getTime())) return String(fechaHoraIso)
  return fecha.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export function obtenerTurnoPorId(id, { signal } = {}) {
  return dedupeApiGet(`/turnos/${id}`, { signal })
}

export function obtenerTurnosPorPaciente(pacienteId, { signal } = {}) {
  return dedupeApiGet(`/turnos/paciente/${pacienteId}`, { signal })
}

export function obtenerTurnosPorMedico(
  medicoId,
  { desde, hasta, signal } = {},
) {
  const query = new URLSearchParams()
  if (desde) query.append('desde', desde)
  if (hasta) query.append('hasta', hasta)

  const queryString = query.toString()
  const path = queryString
    ? `/turnos/medico/${medicoId}?${queryString}`
    : `/turnos/medico/${medicoId}`

  return dedupeApiGet(path, { signal })
}

export function obtenerTurnosDisponibles({
  medicoId,
  especialidadId,
  fecha,
  signal,
} = {}) {
  const query = new URLSearchParams()
  query.append('medicoId', String(medicoId))
  query.append('especialidadId', String(especialidadId))
  query.append('fecha', String(fecha))

  return dedupeApiGet(`/turnos/disponibles?${query.toString()}`, { signal })
}

async function mutarTurnos(ejecutar) {
  const prefijos = ['/turnos', '/disponibilidades']
  invalidarGetEnVuelo(...prefijos)

  try {
    return await ejecutar()
  } finally {
    invalidarGetEnVuelo(...prefijos)
  }
}

export function crearTurno(datos, { signal } = {}) {
  return mutarTurnos(() => api.post('/turnos', datos, { signal }))
}

export function cancelarTurno(id, { motivo }, { signal } = {}) {
  return mutarTurnos(() =>
    api.patch(`/turnos/${id}/cancelar`, { motivo }, { signal }),
  )
}

export function reprogramarTurno(id, { nuevaFechaHoraInicio }, { signal } = {}) {
  return mutarTurnos(() =>
    api.patch(
      `/turnos/${id}/reprogramar`,
      { nuevaFechaHoraInicio },
      { signal },
    ),
  )
}

export function cambiarEstadoTurno(
  id,
  { estado, observaciones },
  { signal } = {},
) {
  return mutarTurnos(() =>
    api.patch(`/turnos/${id}/estado`, { estado, observaciones }, { signal }),
  )
}

import { api } from './api.js'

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
  },
  {
    id: ESTADO_TURNO.CONFIRMADO,
    nombre: 'Confirmado',
    claseCss: 'clinica-badge--turno-confirmado',
  },
  {
    id: ESTADO_TURNO.ATENDIDO,
    nombre: 'Atendido',
    claseCss: 'clinica-badge--turno-atendido',
  },
  {
    id: ESTADO_TURNO.CANCELADO,
    nombre: 'Cancelado',
    claseCss: 'clinica-badge--turno-cancelado',
  },
  {
    id: ESTADO_TURNO.AUSENTE,
    nombre: 'Ausente',
    claseCss: 'clinica-badge--turno-ausente',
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
    }
  )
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

export async function obtenerTurnoPorId(id, { signal } = {}) {
  return api.get(`/turnos/${id}`, { signal })
}

export async function obtenerTurnosPorPaciente(pacienteId, { signal } = {}) {
  return api.get(`/turnos/paciente/${pacienteId}`, { signal })
}

export async function obtenerTurnosPorMedico(medicoId, { desde, hasta, signal } = {}) {
  const query = new URLSearchParams()
  if (desde) query.append('desde', desde)
  if (hasta) query.append('hasta', hasta)

  const queryString = query.toString()
  const path = queryString
    ? `/turnos/medico/${medicoId}?${queryString}`
    : `/turnos/medico/${medicoId}`

  return api.get(path, { signal })
}

export async function obtenerTurnosDisponibles({ medicoId, especialidadId, fecha, signal } = {}) {
  const query = new URLSearchParams()
  query.append('medicoId', String(medicoId))
  query.append('especialidadId', String(especialidadId))
  query.append('fecha', String(fecha))

  return api.get(`/turnos/disponibles?${query.toString()}`, { signal })
}

export async function crearTurno(datos, { signal } = {}) {
  return api.post('/turnos', datos, { signal })
}

export async function cancelarTurno(id, { motivo }, { signal } = {}) {
  return api.patch(`/turnos/${id}/cancelar`, { motivo }, { signal })
}

export async function reprogramarTurno(id, { nuevaFechaHoraInicio }, { signal } = {}) {
  return api.patch(`/turnos/${id}/reprogramar`, { nuevaFechaHoraInicio }, { signal })
}

export async function cambiarEstadoTurno(id, { estado, observaciones }, { signal } = {}) {
  return api.patch(`/turnos/${id}/estado`, { estado, observaciones }, { signal })
}

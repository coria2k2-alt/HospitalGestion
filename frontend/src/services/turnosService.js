import { api } from './api.js'

export const ESTADO_TURNO = {
  RESERVADO: 1,
  CONFIRMADO: 2,
  ATENDIDO: 3,
  CANCELADO: 4,
  AUSENTE: 5,
}

export const ESTADOS_TURNO_INFO = [
  { id: 1, nombre: 'Reservado', claseCss: 'badge-reservado' },
  { id: 2, nombre: 'Confirmado', claseCss: 'badge-confirmado' },
  { id: 3, nombre: 'Atendido', claseCss: 'badge-atendido' },
  { id: 4, nombre: 'Cancelado', claseCss: 'badge-cancelado' },
  { id: 5, nombre: 'Ausente', claseCss: 'badge-ausente' },
]

export function getEstadoTurnoInfo(estadoId) {
  const info = ESTADOS_TURNO_INFO.find((e) => e.id === Number(estadoId))
  return info ?? { id: estadoId, nombre: `Estado ${estadoId}`, claseCss: 'badge-default' }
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

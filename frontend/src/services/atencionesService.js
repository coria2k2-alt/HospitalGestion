import { api } from './api.js'
import { ESTADO_TURNO, normalizarEstadoTurno } from './turnosService.js'

export { ESTADO_TURNO }

export const ESTADO_ATENCION = {
  EN_CURSO: 'EnCurso',
  CERRADA: 'Cerrada',
  CANCELADA: 'Cancelada',
}

const ESTADOS_ATENCION_INFO = {
  EnCurso: { nombre: 'En curso', claseCss: 'clinica-badge--encurso' },
  Cerrada: { nombre: 'Cerrada', claseCss: 'clinica-badge--cerrada' },
  Cancelada: { nombre: 'Cancelada', claseCss: 'clinica-badge--cancelada' },
}

function normalizarTexto(estado) {
  return String(estado ?? '')
    .trim()
    .toLowerCase()
}

export function normalizarEstadoAtencion(estado) {
  if (typeof estado === 'number') {
    return ESTADO_ATENCION[Object.keys(ESTADO_ATENCION)[estado - 1]] ?? String(estado)
  }

  const texto = normalizarTexto(estado)

  if (texto === 'encurso') return ESTADO_ATENCION.EN_CURSO
  if (texto === 'cerrada') return ESTADO_ATENCION.CERRADA
  if (texto === 'cancelada') return ESTADO_ATENCION.CANCELADA

  return String(estado ?? '')
}

export function getEstadoAtencionInfo(estado) {
  const nombre = normalizarEstadoAtencion(estado)

  return (
    ESTADOS_ATENCION_INFO[nombre] ?? {
      nombre: nombre || 'Sin estado',
      claseCss: 'clinica-badge--neutral',
    }
  )
}

export function getEstadoTurnoNombre(estado) {
  return normalizarEstadoTurno(estado)
}

export async function obtenerAtencionPorId(id, { signal } = {}) {
  return api.get(`/atenciones/${id}`, { signal })
}

export async function listarAtencionesPorPaciente(pacienteId, { signal } = {}) {
  return api.get(`/atenciones/paciente/${pacienteId}`, { signal })
}

export async function listarAtencionesPorMedico(medicoId, { signal } = {}) {
  return api.get(`/atenciones/medico/${medicoId}`, { signal })
}

export async function crearAtencion(datos, { signal } = {}) {
  return api.post('/atenciones', datos, { signal })
}

export async function cerrarAtencion(id, datos = {}, { signal } = {}) {
  return api.patch(`/atenciones/${id}/cerrar`, datos, { signal })
}

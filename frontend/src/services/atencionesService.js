import { api } from './api.js'

export const ESTADO_ATENCION = {
  EN_CURSO: 'EnCurso',
  CERRADA: 'Cerrada',
  CANCELADA: 'Cancelada',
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

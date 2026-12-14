import { api } from './api.js'

export const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' },
  { id: 6, nombre: 'Sábado' },
  { id: 7, nombre: 'Domingo' },
]

export function getNombreDia(diaId) {
  const dia = DIAS_SEMANA.find((d) => d.id === Number(diaId))
  return dia ? dia.nombre : `Día ${diaId}`
}

function normalizarHora(horaStr) {
  if (!horaStr) return '00:00:00'
  if (horaStr.length === 5) {
    return `${horaStr}:00`
  }
  return horaStr
}

export async function obtenerDisponibilidadesPorMedico(medicoId, { soloActivas, signal } = {}) {
  const query = new URLSearchParams()
  query.append('medicoId', String(medicoId))
  if (soloActivas !== undefined && soloActivas !== null) {
    query.append('soloActivas', String(soloActivas))
  }

  return api.get(`/disponibilidades?${query.toString()}`, { signal })
}

export async function obtenerDisponibilidadPorId(id, { signal } = {}) {
  return api.get(`/disponibilidades/${id}`, { signal })
}

export async function crearDisponibilidad(datos, { signal } = {}) {
  const payload = {
    ...datos,
    horaInicio: normalizarHora(datos.horaInicio),
    horaFin: normalizarHora(datos.horaFin),
  }
  return api.post('/disponibilidades', payload, { signal })
}

export async function actualizarDisponibilidad(id, datos, { signal } = {}) {
  const payload = {
    ...datos,
    horaInicio: normalizarHora(datos.horaInicio),
    horaFin: normalizarHora(datos.horaFin),
  }
  return api.put(`/disponibilidades/${id}`, payload, { signal })
}

export async function cambiarEstadoDisponibilidad(id, activa, { signal } = {}) {
  return api.patch(`/disponibilidades/${id}/estado`, { activa }, { signal })
}

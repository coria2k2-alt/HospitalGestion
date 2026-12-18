import { api } from './api.js'

export function normalizarMedicoResumen(medico) {
  const id = Number(medico?.id)

  if (!Number.isInteger(id) || id <= 0) {
    return null
  }

  return {
    id,
    nombreCompleto: String(medico?.nombreCompleto ?? '').trim(),
    matricula: String(medico?.matricula ?? '').trim(),
  }
}

export async function obtenerMedicosPorEspecialidad(especialidadId, { signal } = {}) {
  const query = new URLSearchParams()
  query.append('especialidadId', String(especialidadId))

  return api.get(`/medicos?${query.toString()}`, { signal })
}

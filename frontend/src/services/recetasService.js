import { api, dedupeApiGet, invalidarGetEnVuelo } from './api.js'

export async function obtenerRecetaPorId(id, { signal } = {}) {
  return dedupeApiGet(`/recetas/${id}`, { signal })
}

export async function listarRecetasPorPaciente(pacienteId, { signal } = {}) {
  return dedupeApiGet(`/recetas/paciente/${pacienteId}`, { signal })
}

export async function listarRecetasPorMedico(medicoId, { signal } = {}) {
  return dedupeApiGet(`/recetas/medico/${medicoId}`, { signal })
}

export async function crearReceta(datos, { signal } = {}) {
  invalidarGetEnVuelo('/recetas')

  try {
    return await api.post('/recetas', datos, { signal })
  } finally {
    invalidarGetEnVuelo('/recetas')
  }
}

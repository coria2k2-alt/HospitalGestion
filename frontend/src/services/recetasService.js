import { api } from './api.js'

export async function obtenerRecetaPorId(id, { signal } = {}) {
  return api.get(`/recetas/${id}`, { signal })
}

export async function listarRecetasPorPaciente(pacienteId, { signal } = {}) {
  return api.get(`/recetas/paciente/${pacienteId}`, { signal })
}

export async function listarRecetasPorMedico(medicoId, { signal } = {}) {
  return api.get(`/recetas/medico/${medicoId}`, { signal })
}

export async function crearReceta(datos, { signal } = {}) {
  return api.post('/recetas', datos, { signal })
}

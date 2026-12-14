import { api } from './api.js'

export async function obtenerEspecialidades({ soloActivas, signal } = {}) {
  const query = new URLSearchParams()
  if (soloActivas !== undefined && soloActivas !== null) {
    query.append('soloActivas', String(soloActivas))
  }

  const queryString = query.toString()
  const path = queryString ? `/especialidades?${queryString}` : '/especialidades'

  return api.get(path, { signal })
}

export async function obtenerEspecialidadPorId(id, { signal } = {}) {
  return api.get(`/especialidades/${id}`, { signal })
}

export async function crearEspecialidad(datos, { signal } = {}) {
  return api.post('/especialidades', datos, { signal })
}

export async function actualizarEspecialidad(id, datos, { signal } = {}) {
  return api.put(`/especialidades/${id}`, datos, { signal })
}

export async function cambiarEstadoEspecialidad(id, activa, { signal } = {}) {
  return api.patch(`/especialidades/${id}/estado`, { activa }, { signal })
}

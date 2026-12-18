import { api } from './api.js'
import { normalizarTexto } from './navigationSearch.js'

export function normalizarEspecialidad(especialidad) {
  const duracion = Number(especialidad?.duracionTurnoMinutos)

  return {
    id: especialidad?.id ?? null,
    nombre: String(especialidad?.nombre ?? '').trim(),
    descripcion: String(especialidad?.descripcion ?? '').trim(),
    duracionTurnoMinutos:
      Number.isFinite(duracion) && duracion > 0 ? duracion : null,
    activa: especialidad?.activa !== false,
  }
}

export function filtrarEspecialidades(especialidades, consulta) {
  const lista = Array.isArray(especialidades) ? especialidades : []
  const terminos = normalizarTexto(consulta).split(/\s+/).filter(Boolean)

  return lista.filter((especialidad) => {
    if (!especialidad?.activa) {
      return false
    }

    if (terminos.length === 0) {
      return true
    }

    const texto = normalizarTexto(
      `${especialidad.nombre} ${especialidad.descripcion}`,
    )

    return terminos.every((termino) => texto.includes(termino))
  })
}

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

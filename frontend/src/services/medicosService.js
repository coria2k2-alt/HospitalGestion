import { dedupeApiGet } from './api.js'

const ESTADOS_USUARIO_POR_ID = {
  1: 'Activo',
  2: 'Inactivo',
  3: 'Pendiente',
}

function normalizarEstado(estado) {
  if (typeof estado === 'number') {
    return ESTADOS_USUARIO_POR_ID[estado] ?? String(estado)
  }

  const texto = String(estado ?? '').trim()

  if (/^\d+$/.test(texto)) {
    return ESTADOS_USUARIO_POR_ID[Number(texto)] ?? texto
  }

  return texto
}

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

export function normalizarMedicoGestion(medico) {
  const id = Number(medico?.id)
  const usuarioId = Number(medico?.usuarioId)

  if (!Number.isInteger(id) || id <= 0) {
    return null
  }

  const estado = normalizarEstado(medico?.estado)
  const especialidadAsignadaId = Number(medico?.especialidadAsignadaId)
  const especialidades = Array.isArray(medico?.especialidades)
    ? medico.especialidades
        .map((nombre) => String(nombre ?? '').trim())
        .filter(Boolean)
    : []

  return {
    id,
    usuarioId: Number.isInteger(usuarioId) && usuarioId > 0 ? usuarioId : null,
    nombreCompleto: String(medico?.nombreCompleto ?? '').trim(),
    email: String(medico?.email ?? '').trim(),
    dni: String(medico?.dni ?? '').trim(),
    matricula: String(medico?.matricula ?? '').trim(),
    telefonoContacto: String(medico?.telefonoContacto ?? '').trim(),
    estado: estado || 'Sin estado',
    activo: estado === 'Activo',
    especialidadAsignadaId:
      Number.isInteger(especialidadAsignadaId) && especialidadAsignadaId > 0
        ? especialidadAsignadaId
        : null,
    especialidadAsignadaNombre: String(
      medico?.especialidadAsignadaNombre ?? '',
    ).trim(),
    especialidades: [...new Set(especialidades)].sort((a, b) =>
      a.localeCompare(b, 'es'),
    ),
  }
}

export function obtenerMedicosPorEspecialidad(especialidadId, { signal } = {}) {
  const query = new URLSearchParams()
  query.append('especialidadId', String(especialidadId))

  return dedupeApiGet(`/medicos?${query.toString()}`, { signal })
}

export function obtenerMedicosGestion({ signal } = {}) {
  return dedupeApiGet('/medicos/gestion', { signal })
}

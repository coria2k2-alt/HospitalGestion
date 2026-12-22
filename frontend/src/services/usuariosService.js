import {
  api,
  dedupeApiGet,
  invalidarGetEnVuelo,
} from './api.js'

export const ROLE_IDS = {
  Administrador: 1,
  Medico: 2,
  Paciente: 3,
}

export const ROLES_FILTRO = [
  { nombre: 'Administrador', label: 'Administrador' },
  { nombre: 'Medico', label: 'Médico' },
  { nombre: 'Paciente', label: 'Paciente' },
]

export const ROLES_CREABLES = [
  { id: ROLE_IDS.Administrador, nombre: 'Administrador', label: 'Administrador' },
  { id: ROLE_IDS.Medico, nombre: 'Medico', label: 'Médico' },
]

export const ESTADOS_USUARIO = {
  Activo: 'Activo',
  Inactivo: 'Inactivo',
  Pendiente: 'Pendiente',
}

export const ESTADOS_FILTRO = [
  { value: ESTADOS_USUARIO.Activo, label: 'Activo' },
  { value: ESTADOS_USUARIO.Inactivo, label: 'Inactivo' },
  { value: ESTADOS_USUARIO.Pendiente, label: 'Pendiente' },
]

export const ESTADOS_CAMBIABLES = [
  ESTADOS_USUARIO.Activo,
  ESTADOS_USUARIO.Inactivo,
]

export const USUARIOS_POR_PAGINA = 10

const ROLE_LABELS = {
  Administrador: 'Administrador',
  Medico: 'Médico',
  Paciente: 'Paciente',
}

export function getRoleLabel(nombre) {
  return ROLE_LABELS[nombre] ?? nombre ?? ''
}

export function getRoleId(nombre) {
  return ROLE_IDS[nombre] ?? null
}

function buildQuery(filtros = {}) {
  const params = new URLSearchParams()
  const busqueda = filtros.busqueda?.trim()

  if (filtros.rol) {
    params.set('rol', filtros.rol)
  }

  if (filtros.estado) {
    params.set('estado', filtros.estado)
  }

  if (busqueda) {
    params.set('busqueda', busqueda)
  }

  const query = params.toString()
  return query ? `/usuarios?${query}` : '/usuarios'
}

export function listarUsuarios(filtros = {}, { signal } = {}) {
  return dedupeApiGet(buildQuery(filtros), { signal })
}

export function obtenerUsuario(id, { signal } = {}) {
  return dedupeApiGet(`/usuarios/${id}`, { signal })
}

async function mutarUsuarios(ejecutar) {
  const prefijos = ['/usuarios', '/medicos']
  invalidarGetEnVuelo(...prefijos)

  try {
    return await ejecutar()
  } finally {
    invalidarGetEnVuelo(...prefijos)
  }
}

export function crearUsuario(payload) {
  return mutarUsuarios(() => api.post('/usuarios', payload))
}

export function actualizarUsuario(id, payload) {
  return mutarUsuarios(() => api.put(`/usuarios/${id}`, payload))
}

export function cambiarEstadoUsuario(id, estado) {
  return mutarUsuarios(() => api.patch(`/usuarios/${id}/estado`, { estado }))
}

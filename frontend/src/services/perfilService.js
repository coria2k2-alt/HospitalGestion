import { api } from './api.js'
import { dedupeGet } from './inflight.js'
import { getToken } from './tokenStorage.js'

export function obtenerPerfil({ signal } = {}) {
  const token = getToken() ?? 'anonimo'

  return dedupeGet(
    `GET /usuarios/me:${token}`,
    () => api.get('/usuarios/me'),
    { signal },
  )
}

export function actualizarPerfil(payload) {
  return api.put('/usuarios/me', payload)
}

export function getNombreCompleto(perfil) {
  if (!perfil) {
    return ''
  }

  return `${perfil.nombre ?? ''} ${perfil.apellido ?? ''}`.trim()
}

export function toDateInputValue(value) {
  if (!value) {
    return ''
  }

  const text = String(value)
  const dateOnly = text.split('T')[0]

  return /^\d{4}-\d{2}-\d{2}$/.test(dateOnly) ? dateOnly : ''
}

export function formatFecha(value) {
  const dateOnly = toDateInputValue(value)

  if (!dateOnly) {
    return 'Sin registrar'
  }

  const [anio, mes, dia] = dateOnly.split('-')
  return `${dia}/${mes}/${anio}`
}

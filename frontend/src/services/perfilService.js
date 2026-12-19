import {
  api,
  dedupeApiGet,
  invalidarGetEnVuelo,
} from './api.js'

export function obtenerPerfil({ signal } = {}) {
  return dedupeApiGet('/usuarios/me', { signal })
}

export async function actualizarPerfil(payload) {
  invalidarGetEnVuelo('/usuarios')

  try {
    return await api.put('/usuarios/me', payload)
  } finally {
    invalidarGetEnVuelo('/usuarios')
  }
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

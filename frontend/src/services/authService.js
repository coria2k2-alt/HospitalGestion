import { api } from './api.js'

export function login(credentials) {
  return api.post('/auth/login', credentials, { auth: false })
}

export function register(paciente) {
  return api.post('/auth/register', paciente, { auth: false })
}

export function getPerfil() {
  return api.get('/usuarios/me')
}

export function getFieldErrors(error) {
  if (!error?.errors || typeof error.errors !== 'object') {
    return {}
  }

  return Object.entries(error.errors).reduce((fields, [key, value]) => {
    const field = key.charAt(0).toLowerCase() + key.slice(1)
    const message = Array.isArray(value) ? value[0] : value

    if (typeof message === 'string' && message.trim()) {
      fields[field] = message
    }

    return fields
  }, {})
}

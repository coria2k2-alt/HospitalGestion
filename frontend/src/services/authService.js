import { api } from './api.js'

export { getFieldErrors } from './apiErrors.js'

export function login(credentials) {
  return api.post('/auth/login', credentials, { auth: false })
}

export function register(paciente) {
  return api.post('/auth/register', paciente, { auth: false })
}

export function getPerfil() {
  return api.get('/usuarios/me')
}

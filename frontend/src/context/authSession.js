import { getTokenClaims, isTokenExpired } from '../services/jwt.js'
import { clearToken, getToken, setToken } from '../services/tokenStorage.js'

function buildUserFromResponse(response, claims) {
  return {
    usuarioId: response?.usuarioId ?? (Number(claims?.usuarioId) || null),
    email: response?.email || claims?.email || '',
    nombreCompleto: response?.nombreCompleto || '',
    rol: response?.rol || claims?.rol || '',
  }
}

function buildUserFromToken(claims) {
  return {
    usuarioId: Number(claims?.usuarioId) || null,
    email: claims?.email || '',
    nombreCompleto: '',
    rol: claims?.rol || '',
  }
}

export function readSession() {
  const token = getToken()
  if (!token) {
    return null
  }

  const claims = getTokenClaims(token)
  if (!claims || !claims.rol || isTokenExpired(claims)) {
    clearToken()
    return null
  }

  return {
    token,
    usuario: buildUserFromToken(claims),
  }
}

export function createSession(response) {
  if (!response?.token) {
    throw new Error('La respuesta de autenticación no incluyó un token.')
  }

  const claims = getTokenClaims(response.token)
  if (!claims || !claims.rol || isTokenExpired(claims)) {
    throw new Error('El token recibido no es válido o ya expiró.')
  }

  setToken(response.token)

  return {
    token: response.token,
    usuario: buildUserFromResponse(response, claims),
  }
}

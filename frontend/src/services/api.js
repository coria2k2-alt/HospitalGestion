import { dedupeGet, invalidarEnVuelo } from './inflight.js'
import { getToken } from './tokenStorage.js'

export const SESSION_EXPIRED_EVENT = 'hg:session-expired'

const DEFAULT_BASE_URL = '/api'
const API_BASE_URL = (
  import.meta.env?.VITE_API_BASE_URL || DEFAULT_BASE_URL
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(
    message,
    {
      status = 0,
      title = '',
      detail = '',
      errors = null,
      traceId = '',
      payload = null,
    } = {},
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.title = title
    this.detail = detail
    this.errors = errors
    this.traceId = traceId
    this.payload = payload
  }
}

export function isAbortError(error) {
  return error?.name === 'AbortError'
}

function buildUrl(path) {
  if (/^https?:\/\//i.test(path)) {
    return path
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  return `${API_BASE_URL}${normalizedPath}`
}

function isJsonResponse(response) {
  return response.headers.get('content-type')?.includes('json') ?? false
}

async function readResponseBody(response) {
  if (response.status === 204 || response.status === 205) {
    return null
  }

  if (response.headers.get('content-length') === '0') {
    return null
  }

  if (isJsonResponse(response)) {
    const text = await response.text()
    return text ? JSON.parse(text) : null
  }

  return response.text()
}

function getFirstValidationError(errors) {
  if (!errors || typeof errors !== 'object') {
    return ''
  }

  for (const value of Object.values(errors)) {
    const messages = Array.isArray(value) ? value : [value]
    const firstMessage = messages.find(
      (message) => typeof message === 'string' && message.trim(),
    )

    if (firstMessage) {
      return firstMessage
    }
  }

  return ''
}

function getErrorMessage(payload) {
  if (payload && typeof payload === 'object') {
    if (typeof payload.detail === 'string' && payload.detail.trim()) {
      return payload.detail
    }

    const validationMessage = getFirstValidationError(payload.errors)
    if (validationMessage) {
      return validationMessage
    }

    if (typeof payload.title === 'string' && payload.title.trim()) {
      return payload.title
    }
  }

  return 'No se pudo completar la solicitud.'
}

function toApiError(status, payload) {
  return new ApiError(getErrorMessage(payload), {
    status,
    title: payload?.title ?? '',
    detail: payload?.detail ?? '',
    errors: payload?.errors ?? null,
    traceId: payload?.traceId ?? '',
    payload,
  })
}

function notifySessionExpired(error) {
  if (typeof window === 'undefined' || !window.dispatchEvent) {
    return
  }

  window.dispatchEvent(
    new CustomEvent(SESSION_EXPIRED_EVENT, { detail: error }),
  )
}

function shouldSerializeBody(body) {
  return (
    body !== undefined &&
    body !== null &&
    typeof body !== 'string' &&
    !(body instanceof FormData) &&
    !(body instanceof Blob)
  )
}

export async function request(path, options = {}) {
  const {
    method = 'GET',
    body,
    auth = true,
    headers: customHeaders,
    ...fetchOptions
  } = options

  const headers = new Headers(customHeaders)
  headers.set('Accept', 'application/json')

  const token = getToken()
  if (auth && token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let requestBody = body
  if (shouldSerializeBody(body)) {
    headers.set('Content-Type', 'application/json')
    requestBody = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(buildUrl(path), {
      method,
      headers,
      body: requestBody,
      ...fetchOptions,
    })
  } catch (error) {
    if (isAbortError(error)) {
      throw error
    }

    throw new ApiError('No se pudo conectar con el servidor.', {
      status: 0,
      payload: error,
    })
  }

  if (response.redirected) {
    throw new ApiError(
      'La API redirigió la solicitud. Revisá la configuración HTTP/HTTPS del servidor.',
      {
        status: response.status,
        title: 'Redirección inesperada',
        detail: 'Configurá el frontend y la API con el mismo esquema HTTP/HTTPS.',
        payload: { redirected: true },
      },
    )
  }

  let payload
  try {
    payload = await readResponseBody(response)
  } catch {
    payload = null
  }

  if (!response.ok) {
    const error = toApiError(response.status, payload)

    if (auth && response.status === 401) {
      notifySessionExpired(error)
    }

    throw error
  }

  return payload
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, body, method: 'POST' }),
  put: (path, body, options) => request(path, { ...options, body, method: 'PUT' }),
  patch: (path, body, options) => request(path, { ...options, body, method: 'PATCH' }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
}

export function dedupeApiGet(path, { signal } = {}) {
  const token = getToken() ?? 'anonimo'

  return dedupeGet(
    `GET ${path}:${token}`,
    () => request(path, { method: 'GET' }),
    { signal },
  )
}

export function invalidarGetEnVuelo(...prefijos) {
  invalidarEnVuelo(prefijos.map((prefijo) => `GET ${prefijo}`))
}

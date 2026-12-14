import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import { createSession, readSession } from './authSession.js'
import { SESSION_EXPIRED_EVENT } from '../services/api.js'
import {
  login as loginRequest,
  register as registerRequest,
} from '../services/authService.js'
import { getTokenClaims } from '../services/jwt.js'
import { obtenerPerfil } from '../services/perfilService.js'
import { clearToken } from '../services/tokenStorage.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)
  const [sesionExpirada, setSesionExpirada] = useState(false)

  const login = useCallback(async (credentials) => {
    const response = await loginRequest(credentials)
    const newSession = createSession(response)
    setSession(newSession)
    setSesionExpirada(false)
    return newSession.usuario
  }, [])

  const register = useCallback(async (paciente) => {
    const response = await registerRequest(paciente)
    const newSession = createSession(response)
    setSession(newSession)
    setSesionExpirada(false)
    return newSession.usuario
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setSession(null)
    setSesionExpirada(false)
  }, [])

  const expireSession = useCallback(() => {
    clearToken()
    setSession(null)
    setSesionExpirada(true)
  }, [])

  const actualizarUsuarioSesion = useCallback((cambios) => {
    setSession((actual) => {
      if (!actual) {
        return actual
      }

      return {
        ...actual,
        usuario: { ...actual.usuario, ...cambios },
      }
    })
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined
    }

    function handleSessionExpired() {
      expireSession()
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)

    return () => {
      window.removeEventListener(SESSION_EXPIRED_EVENT, handleSessionExpired)
    }
  }, [expireSession])

  useEffect(() => {
    if (!session?.token || session.usuario?.nombreCompleto) {
      return undefined
    }

    const controller = new AbortController()

    async function hidratarUsuario() {
      try {
        const perfil = await obtenerPerfil({ signal: controller.signal })

        if (controller.signal.aborted) {
          return
        }

        actualizarUsuarioSesion({
          email: perfil.email,
          nombreCompleto: `${perfil.nombre} ${perfil.apellido}`.trim(),
        })
      } catch {
        return
      }
    }

    hidratarUsuario()

    return () => {
      controller.abort()
    }
  }, [
    session?.token,
    session?.usuario?.nombreCompleto,
    actualizarUsuarioSesion,
  ])

  useEffect(() => {
    if (!session?.token || typeof window === 'undefined') {
      return undefined
    }

    const claims = getTokenClaims(session.token)
    if (!claims?.expiraEn) {
      return undefined
    }

    const delay = Math.max(0, claims.expiraEn * 1000 - Date.now())
    const timeoutId = window.setTimeout(
      expireSession,
      Math.min(delay, 2147483647),
    )

    return () => {
      window.clearTimeout(timeoutId)
    }
  }, [session, expireSession])

  const value = useMemo(
    () => ({
      usuario: session?.usuario ?? null,
      token: session?.token ?? null,
      rol: session?.usuario?.rol ?? null,
      estaAutenticado: Boolean(session),
      sesionExpirada,
      login,
      register,
      logout,
      actualizarUsuarioSesion,
    }),
    [
      session,
      sesionExpirada,
      login,
      register,
      logout,
      actualizarUsuarioSesion,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

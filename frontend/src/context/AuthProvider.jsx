import { useCallback, useMemo, useState } from 'react'
import { AuthContext } from './AuthContext.js'
import { createSession, readSession } from './authSession.js'
import {
  login as loginRequest,
  register as registerRequest,
} from '../services/authService.js'
import { clearToken } from '../services/tokenStorage.js'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession)

  const login = useCallback(async (credentials) => {
    const response = await loginRequest(credentials)
    const newSession = createSession(response)
    setSession(newSession)
    return newSession.usuario
  }, [])

  const register = useCallback(async (paciente) => {
    const response = await registerRequest(paciente)
    const newSession = createSession(response)
    setSession(newSession)
    return newSession.usuario
  }, [])

  const logout = useCallback(() => {
    clearToken()
    setSession(null)
  }, [])

  const value = useMemo(
    () => ({
      usuario: session?.usuario ?? null,
      token: session?.token ?? null,
      rol: session?.usuario?.rol ?? null,
      estaAutenticado: Boolean(session),
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

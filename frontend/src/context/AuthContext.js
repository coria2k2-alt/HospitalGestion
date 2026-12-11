import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

export const ROLES = {
  ADMINISTRADOR: 'Administrador',
  MEDICO: 'Medico',
  PACIENTE: 'Paciente',
}

const ROLE_HOME = {
  [ROLES.ADMINISTRADOR]: '/admin',
  [ROLES.MEDICO]: '/medico',
  [ROLES.PACIENTE]: '/paciente',
}

export function getHomeForRole(rol) {
  return ROLE_HOME[rol] ?? '/'
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.')
  }

  return context
}

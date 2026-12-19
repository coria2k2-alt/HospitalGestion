import { createContext, useContext } from 'react'

export const PerfilContext = createContext(null)

export function usePerfilContext() {
  const context = useContext(PerfilContext)

  if (!context) {
    throw new Error('usePerfilContext debe usarse dentro de PerfilProvider.')
  }

  return context
}

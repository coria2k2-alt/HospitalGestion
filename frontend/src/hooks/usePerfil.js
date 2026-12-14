import { useCallback, useEffect, useState } from 'react'
import { obtenerPerfil } from '../services/perfilService.js'

export function usePerfil() {
  const [perfil, setPerfil] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarPerfil() {
      setCargando(true)
      setError('')

      try {
        const data = await obtenerPerfil({ signal: controller.signal })

        if (!controller.signal.aborted) {
          setPerfil(data)
          setVersion((actual) => actual + 1)
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setError(
            requestError?.message || 'No se pudo cargar el perfil.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarPerfil()

    return () => {
      controller.abort()
    }
  }, [recarga])

  const recargar = useCallback(() => {
    setRecarga((actual) => actual + 1)
  }, [])

  return { perfil, cargando, error, recargar, setPerfil, version }
}

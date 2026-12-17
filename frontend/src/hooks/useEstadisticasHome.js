import { useCallback, useEffect, useState } from 'react'
import { obtenerEstadisticasHome } from '../services/estadisticasService.js'

export function useEstadisticasHome({
  rol,
  perfilId = null,
  esperando = false,
} = {}) {
  const [metricas, setMetricas] = useState([])
  const [huboFallo, setHuboFallo] = useState(false)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    if (esperando) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarEstadisticas() {
      setCargando(true)
      setError('')

      try {
        const data = await obtenerEstadisticasHome(rol, {
          perfilId,
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          setMetricas(Array.isArray(data?.metricas) ? data.metricas : [])
          setHuboFallo(Boolean(data?.huboFallo))
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setMetricas([])
          setHuboFallo(false)
          setError(
            requestError?.message ||
              'No se pudieron cargar los indicadores.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarEstadisticas()

    return () => {
      controller.abort()
    }
  }, [rol, perfilId, esperando, recarga])

  const recargar = useCallback(() => {
    setRecarga((actual) => actual + 1)
  }, [])

  return { metricas, huboFallo, cargando, error, recargar }
}

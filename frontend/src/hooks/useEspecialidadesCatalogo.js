import { useCallback, useEffect, useState } from 'react'
import {
  normalizarEspecialidad,
  obtenerEspecialidades,
} from '../services/especialidadesService.js'

export function useEspecialidadesCatalogo() {
  const [especialidades, setEspecialidades] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarEspecialidades() {
      setCargando(true)
      setError('')

      try {
        const data = await obtenerEspecialidades({
          soloActivas: true,
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          const lista = Array.isArray(data) ? data : []
          setEspecialidades(
            lista.map(normalizarEspecialidad).filter((item) => item.activa),
          )
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setEspecialidades([])
          setError(
            requestError?.message ||
              'No se pudo cargar el catálogo de especialidades.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarEspecialidades()

    return () => {
      controller.abort()
    }
  }, [recarga])

  const recargar = useCallback(() => {
    setCargando(true)
    setError('')
    setRecarga((actual) => actual + 1)
  }, [])

  return { especialidades, cargando, error, recargar }
}

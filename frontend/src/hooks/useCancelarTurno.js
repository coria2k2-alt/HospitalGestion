import { useCallback, useEffect, useRef, useState } from 'react'
import { cancelarTurno } from '../services/turnosService.js'
import { obtenerMensajeErrorCancelacion } from '../components/turnos/cancelacionTurno.js'

export function useCancelarTurno({ onCancelado, onRecargar } = {}) {
  const [turno, setTurno] = useState(null)
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState(null)
  const controllerRef = useRef(null)
  const montadoRef = useRef(true)
  const enviandoRef = useRef(false)

  useEffect(() => {
    montadoRef.current = true

    return () => {
      montadoRef.current = false
      controllerRef.current?.abort()
      controllerRef.current = null
    }
  }, [])

  const abrir = useCallback((turnoSeleccionado) => {
    setError(null)
    setTurno(turnoSeleccionado)
  }, [])

  const cerrar = useCallback(() => {
    if (enviandoRef.current) {
      return
    }

    setError(null)
    setTurno(null)
  }, [])

  const confirmar = useCallback(
    async (motivo) => {
      if (!turno || enviandoRef.current) {
        return
      }

      enviandoRef.current = true
      controllerRef.current?.abort()
      const controller = new AbortController()
      controllerRef.current = controller

      setCargando(true)
      setError(null)

      try {
        const actualizado = await cancelarTurno(
          turno.id,
          { motivo },
          { signal: controller.signal },
        )

        if (controller.signal.aborted || !montadoRef.current) {
          return
        }

        onCancelado?.(actualizado)
        setTurno(null)
      } catch (err) {
        if (err?.name === 'AbortError' || !montadoRef.current) {
          return
        }

        if (err?.status === 401) {
          return
        }

        const status = err?.status ?? 0
        setError({
          mensaje: obtenerMensajeErrorCancelacion(err),
          status,
        })

        if (status === 400 || status === 404 || status === 409) {
          onRecargar?.()
        }
      } finally {
        if (controllerRef.current === controller) {
          controllerRef.current = null
          enviandoRef.current = false

          if (montadoRef.current) {
            setCargando(false)
          }
        }
      }
    },
    [turno, onCancelado, onRecargar],
  )

  return { turno, cargando, error, abrir, cerrar, confirmar }
}

export default useCancelarTurno

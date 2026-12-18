import { useCallback, useEffect, useState } from 'react'
import {
  normalizarTurnoDisponible,
  obtenerTurnosDisponibles,
} from '../services/turnosService.js'

const ESTADO_INICIAL = {
  clave: '',
  disponibles: [],
  cargando: false,
  error: '',
}

function esFechaISO(fecha) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(fecha ?? ''))
}

export function useTurnosDisponibles({ medicoId, especialidadId, fecha } = {}) {
  const [estado, setEstado] = useState(ESTADO_INICIAL)
  const [recarga, setRecarga] = useState(0)

  const medico = Number(medicoId)
  const especialidad = Number(especialidadId)
  const hayParametros =
    Number.isInteger(medico) &&
    medico > 0 &&
    Number.isInteger(especialidad) &&
    especialidad > 0 &&
    esFechaISO(fecha)

  const clave = hayParametros ? `${especialidad}-${medico}-${fecha}` : ''

  useEffect(() => {
    if (!hayParametros) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarDisponibles() {
      setEstado({
        clave,
        disponibles: [],
        cargando: true,
        error: '',
      })

      try {
        const data = await obtenerTurnosDisponibles({
          medicoId: medico,
          especialidadId: especialidad,
          fecha,
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          const lista = (Array.isArray(data) ? data : [])
            .map(normalizarTurnoDisponible)
            .filter(Boolean)

          setEstado({
            clave,
            disponibles: lista,
            cargando: false,
            error: '',
          })
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setEstado({
            clave,
            disponibles: [],
            cargando: false,
            error:
              requestError?.message ||
              'No se pudieron cargar los horarios disponibles.',
          })
        }
      }
    }

    cargarDisponibles()

    return () => {
      controller.abort()
    }
  }, [hayParametros, clave, medico, especialidad, fecha, recarga])

  const coincide = hayParametros && estado.clave === clave

  const recargar = useCallback(() => {
    setEstado((actual) =>
      actual.clave
        ? { ...actual, cargando: true, error: '' }
        : actual,
    )
    setRecarga((actual) => actual + 1)
  }, [])

  return {
    disponibles: coincide ? estado.disponibles : [],
    cargando: hayParametros && (!coincide || estado.cargando),
    error: coincide ? estado.error : '',
    recargar,
  }
}

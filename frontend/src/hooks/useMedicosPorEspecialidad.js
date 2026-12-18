import { useCallback, useEffect, useState } from 'react'
import {
  normalizarMedicoResumen,
  obtenerMedicosPorEspecialidad,
} from '../services/medicosService.js'

const ESTADO_INICIAL = {
  especialidadId: null,
  medicos: [],
  cargando: false,
  error: '',
}

export function useMedicosPorEspecialidad(especialidadId) {
  const [estado, setEstado] = useState(ESTADO_INICIAL)
  const [recarga, setRecarga] = useState(0)

  const idActual = Number(especialidadId)
  const tieneEspecialidad =
    Number.isInteger(idActual) && idActual > 0

  useEffect(() => {
    if (!tieneEspecialidad) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarMedicos() {
      setEstado({
        especialidadId: idActual,
        medicos: [],
        cargando: true,
        error: '',
      })

      try {
        const data = await obtenerMedicosPorEspecialidad(idActual, {
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          const lista = (Array.isArray(data) ? data : [])
            .map(normalizarMedicoResumen)
            .filter(Boolean)

          setEstado({
            especialidadId: idActual,
            medicos: lista,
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
            especialidadId: idActual,
            medicos: [],
            cargando: false,
            error:
              requestError?.message ||
              'No se pudieron cargar los médicos de la especialidad.',
          })
        }
      }
    }

    cargarMedicos()

    return () => {
      controller.abort()
    }
  }, [idActual, tieneEspecialidad, recarga])

  const coincide =
    tieneEspecialidad && estado.especialidadId === idActual

  const recargar = useCallback(() => {
    setEstado((actual) =>
      actual.especialidadId === idActual
        ? { ...actual, cargando: true, error: '' }
        : actual,
    )
    setRecarga((actual) => actual + 1)
  }, [idActual])

  return {
    medicos: coincide ? estado.medicos : [],
    cargando: tieneEspecialidad && (!coincide || estado.cargando),
    error: coincide ? estado.error : '',
    recargar,
  }
}

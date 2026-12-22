import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  buscarPacientesHistoriaClinica,
  obtenerHistoriaClinicaPaciente,
} from '../services/historiaClinicaService.js'

const TAMANO_PAGINA = 10

export function useHistoriaClinicaMedico({ habilitado = true } = {}) {
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [pacientes, setPacientes] = useState([])
  const [total, setTotal] = useState(0)
  const [cargandoPacientes, setCargandoPacientes] = useState(true)
  const [errorPacientes, setErrorPacientes] = useState('')
  const [recargaPacientes, setRecargaPacientes] = useState(0)

  const [pacienteSeleccionadoId, setPacienteSeleccionadoId] = useState(null)
  const [historia, setHistoria] = useState(null)
  const [cargandoHistoria, setCargandoHistoria] = useState(false)
  const [errorHistoria, setErrorHistoria] = useState('')
  const [recargaHistoria, setRecargaHistoria] = useState(0)

  const totalPaginas = useMemo(
    () => Math.max(1, Math.ceil(total / TAMANO_PAGINA)),
    [total],
  )

  useEffect(() => {
    if (!habilitado) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarPacientes() {
      setCargandoPacientes(true)
      setErrorPacientes('')

      try {
        const data = await buscarPacientesHistoriaClinica({
          busqueda,
          pagina,
          tamanoPagina: TAMANO_PAGINA,
          signal: controller.signal,
        })

        if (controller.signal.aborted) {
          return
        }

        const nuevoTotal = Number.isFinite(data?.total) ? data.total : 0
        const paginas = Math.max(1, Math.ceil(nuevoTotal / TAMANO_PAGINA))

        setPacientes(Array.isArray(data?.pacientes) ? data.pacientes : [])
        setTotal(nuevoTotal)

        if (pagina > paginas) {
          setPagina(paginas)
        }
      } catch (requestError) {
        if (
          requestError?.name === 'AbortError' ||
          controller.signal.aborted
        ) {
          return
        }

        setPacientes([])
        setTotal(0)
        setErrorPacientes(
          requestError?.message ||
            'No se pudieron cargar los pacientes vinculados.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargandoPacientes(false)
        }
      }
    }

    cargarPacientes()

    return () => {
      controller.abort()
    }
  }, [habilitado, busqueda, pagina, recargaPacientes])

  useEffect(() => {
    if (!habilitado || !pacienteSeleccionadoId) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarHistoria() {
      setCargandoHistoria(true)
      setErrorHistoria('')

      try {
        const data = await obtenerHistoriaClinicaPaciente(
          pacienteSeleccionadoId,
          { signal: controller.signal },
        )

        if (controller.signal.aborted) {
          return
        }

        setHistoria(data ?? null)
      } catch (requestError) {
        if (
          requestError?.name === 'AbortError' ||
          controller.signal.aborted
        ) {
          return
        }

        setHistoria(null)
        setErrorHistoria(
          requestError?.message ||
            'No se pudo cargar la historia clínica del paciente.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargandoHistoria(false)
        }
      }
    }

    cargarHistoria()

    return () => {
      controller.abort()
    }
  }, [habilitado, pacienteSeleccionadoId, recargaHistoria])

  const buscar = useCallback((texto) => {
    setBusqueda(texto?.trim() ?? '')
    setPagina(1)
    setRecargaPacientes((actual) => actual + 1)
  }, [])

  const limpiarBusqueda = useCallback(() => {
    setBusqueda('')
    setPagina(1)
    setRecargaPacientes((actual) => actual + 1)
  }, [])

  const irAPagina = useCallback((nuevaPagina) => {
    if (nuevaPagina < 1) {
      return
    }

    setPagina(nuevaPagina)
  }, [])

  const seleccionarPaciente = useCallback(
    (pacienteId) => {
      setCargandoHistoria(true)

      if (pacienteId === pacienteSeleccionadoId) {
        setRecargaHistoria((actual) => actual + 1)
        return
      }

      setPacienteSeleccionadoId(pacienteId)
      setHistoria(null)
      setErrorHistoria('')
    },
    [pacienteSeleccionadoId],
  )

  const recargarPacientes = useCallback(() => {
    setRecargaPacientes((actual) => actual + 1)
  }, [])

  const recargarHistoria = useCallback(() => {
    setRecargaHistoria((actual) => actual + 1)
  }, [])

  return {
    busqueda,
    pagina,
    tamanoPagina: TAMANO_PAGINA,
    pacientes,
    total,
    totalPaginas,
    cargandoPacientes,
    errorPacientes,
    pacienteSeleccionadoId,
    historia,
    cargandoHistoria,
    errorHistoria,
    buscar,
    limpiarBusqueda,
    irAPagina,
    seleccionarPaciente,
    recargarPacientes,
    recargarHistoria,
  }
}

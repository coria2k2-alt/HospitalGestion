import { useEffect, useMemo, useState } from 'react'
import {
  fechaLocalAIsoUtc,
  rangoFechasInvalido,
} from '../components/agenda/agendaFechas.js'
import {
  ESTADO_ATENCION,
  listarAtencionesPorMedico,
  normalizarEstadoAtencion,
} from '../services/atencionesService.js'
import { normalizarTexto } from '../services/navigationSearch.js'
import { listarRecetasPorMedico } from '../services/recetasService.js'

export const RECETAS_POR_PAGINA = 10

function esAbortado(error, signal) {
  return error?.name === 'AbortError' || signal?.aborted
}

export function useRecetasMedico(medicoId) {
  const [recetas, setRecetas] = useState([])
  const [cargandoRecetas, setCargandoRecetas] = useState(true)
  const [errorRecetas, setErrorRecetas] = useState('')
  const [recargaRecetas, setRecargaRecetas] = useState(0)

  const [atenciones, setAtenciones] = useState([])
  const [cargandoAtenciones, setCargandoAtenciones] = useState(true)
  const [errorAtenciones, setErrorAtenciones] = useState('')
  const [recargaAtenciones, setRecargaAtenciones] = useState(0)

  const [filtroPaciente, setFiltroPaciente] = useState('')
  const [filtroDesde, setFiltroDesde] = useState('')
  const [filtroHasta, setFiltroHasta] = useState('')
  const [pagina, setPagina] = useState(1)

  useEffect(() => {
    const controller = new AbortController()
    const id = Number(medicoId)

    if (!Number.isInteger(id) || id <= 0) {
      return undefined
    }

    async function cargarRecetas() {
      setCargandoRecetas(true)
      setErrorRecetas('')

      try {
        const data = await listarRecetasPorMedico(id, {
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          setRecetas(Array.isArray(data) ? data : [])
        }
      } catch (error) {
        if (esAbortado(error, controller.signal)) {
          return
        }

        setRecetas([])
        setErrorRecetas(
          error?.message || 'No se pudieron cargar tus recetas.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargandoRecetas(false)
        }
      }
    }

    cargarRecetas()

    return () => {
      controller.abort()
    }
  }, [medicoId, recargaRecetas])

  useEffect(() => {
    const controller = new AbortController()
    const id = Number(medicoId)

    if (!Number.isInteger(id) || id <= 0) {
      return undefined
    }

    async function cargarAtenciones() {
      setCargandoAtenciones(true)
      setErrorAtenciones('')

      try {
        const data = await listarAtencionesPorMedico(id, {
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          setAtenciones(Array.isArray(data) ? data : [])
        }
      } catch (error) {
        if (esAbortado(error, controller.signal)) {
          return
        }

        setAtenciones([])
        setErrorAtenciones(
          error?.message || 'No se pudieron cargar tus atenciones.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargandoAtenciones(false)
        }
      }
    }

    cargarAtenciones()

    return () => {
      controller.abort()
    }
  }, [medicoId, recargaAtenciones])

  const atencionesDisponibles = useMemo(
    () =>
      atenciones.filter(
        (atencion) =>
          normalizarEstadoAtencion(atencion.estado) !==
          ESTADO_ATENCION.CANCELADA,
      ),
    [atenciones],
  )

  const rangoInvalido = rangoFechasInvalido(filtroDesde, filtroHasta)

  const recetasFiltradas = useMemo(() => {
    const terminos = normalizarTexto(filtroPaciente)
      .split(/\s+/)
      .filter(Boolean)
    const desdeUtc = fechaLocalAIsoUtc(filtroDesde, false)
    const hastaUtc = fechaLocalAIsoUtc(filtroHasta, true)
    const desdeMs = desdeUtc ? Date.parse(desdeUtc) : null
    const hastaMs = hastaUtc ? Date.parse(hastaUtc) : null

    if (rangoInvalido) {
      return []
    }

    return recetas.filter((receta) => {
      if (terminos.length > 0) {
        const paciente = normalizarTexto(receta.pacienteNombreCompleto)
        if (!terminos.every((termino) => paciente.includes(termino))) {
          return false
        }
      }

      if (desdeMs !== null || hastaMs !== null) {
        const fechaMs = Date.parse(receta.fechaEmision)

        if (Number.isNaN(fechaMs)) {
          return false
        }

        if (desdeMs !== null && fechaMs < desdeMs) {
          return false
        }

        if (hastaMs !== null && fechaMs > hastaMs) {
          return false
        }
      }

      return true
    })
  }, [
    recetas,
    filtroPaciente,
    filtroDesde,
    filtroHasta,
    rangoInvalido,
  ])

  const total = recetasFiltradas.length
  const totalPaginas = Math.max(
    1,
    Math.ceil(total / RECETAS_POR_PAGINA),
  )
  const paginaActual = Math.min(pagina, totalPaginas)
  const recetasPagina = recetasFiltradas.slice(
    (paginaActual - 1) * RECETAS_POR_PAGINA,
    paginaActual * RECETAS_POR_PAGINA,
  )
  const hayFiltros = Boolean(filtroPaciente.trim() || filtroDesde || filtroHasta)

  const cambiarFiltroPaciente = (valor) => {
    setFiltroPaciente(valor)
    setPagina(1)
  }

  const cambiarFiltroDesde = (valor) => {
    setFiltroDesde(valor)
    setPagina(1)
  }

  const cambiarFiltroHasta = (valor) => {
    setFiltroHasta(valor)
    setPagina(1)
  }

  const limpiarFiltros = () => {
    setFiltroPaciente('')
    setFiltroDesde('')
    setFiltroHasta('')
    setPagina(1)
  }

  const irAPagina = (nuevaPagina) => {
    const destino = Math.min(
      totalPaginas,
      Math.max(1, Number(nuevaPagina) || 1),
    )
    setPagina(destino)
  }

  const recargarRecetas = () => {
    setRecargaRecetas((actual) => actual + 1)
  }

  const recargarAtenciones = () => {
    setRecargaAtenciones((actual) => actual + 1)
  }

  return {
    recetas: recetasPagina,
    total,
    pagina: paginaActual,
    totalPaginas,
    recetasPorPagina: RECETAS_POR_PAGINA,
    cargandoRecetas,
    errorRecetas,
    atencionesDisponibles,
    cargandoAtenciones,
    errorAtenciones,
    filtroPaciente,
    filtroDesde,
    filtroHasta,
    rangoInvalido,
    hayFiltros,
    cambiarFiltroPaciente,
    cambiarFiltroDesde,
    cambiarFiltroHasta,
    limpiarFiltros,
    irAPagina,
    recargarRecetas,
    recargarAtenciones,
  }
}

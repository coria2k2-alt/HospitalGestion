import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import HistorialPaciente from '../../components/atenciones/HistorialPaciente.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { usePerfil } from '../../hooks/usePerfil.js'
import { listarAtencionesPorPaciente } from '../../services/atencionesService.js'
import { listarHistoriaPorPaciente } from '../../services/historiaClinicaService.js'

export default function PacienteHistorial() {
  const { perfil, cargando: cargandoPerfil, error: errorPerfil, recargar } =
    usePerfil()
  const [atenciones, setAtenciones] = useState([])
  const [historia, setHistoria] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    if (!perfil?.pacienteId) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarHistorial() {
      setCargando(true)
      setError('')

      try {
        const [atencionesData, historiaData] = await Promise.all([
          listarAtencionesPorPaciente(perfil.pacienteId, {
            signal: controller.signal,
          }),
          listarHistoriaPorPaciente(perfil.pacienteId, {
            signal: controller.signal,
          }),
        ])

        if (!controller.signal.aborted) {
          setAtenciones(Array.isArray(atencionesData) ? atencionesData : [])
          setHistoria(Array.isArray(historiaData) ? historiaData : [])
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setAtenciones([])
          setHistoria([])
          setError(
            requestError?.message ||
              'No se pudo cargar tu historia clínica.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarHistorial()

    return () => {
      controller.abort()
    }
  }, [perfil?.pacienteId, recarga])

  if (cargandoPerfil) {
    return <LoadingState mensaje="Cargando tu información..." />
  }

  if (errorPerfil) {
    return (
      <section className="page">
        <Alert variant="error" title="No se pudo cargar tu perfil">
          {errorPerfil}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargar}
          >
            Reintentar
          </button>
        </Alert>
      </section>
    )
  }

  if (!perfil?.pacienteId) {
    return (
      <section className="page">
        <Alert variant="warning">
          No se encontró un perfil de paciente asociado a esta cuenta.
        </Alert>
        <Link className="perfil-link" to="/paciente">
          Volver al inicio
        </Link>
      </section>
    )
  }

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Portal del paciente</p>
        <h1>Mi historial clínico</h1>
        <p className="page-subtitle">
          Consultá las atenciones recibidas y la evolución registrada por tus
          médicos.
        </p>
      </header>

      <Link className="perfil-link" to="/paciente">
        Volver al inicio
      </Link>

      {cargando && <LoadingState mensaje="Cargando tu historial..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudo cargar el historial">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={() => setRecarga((actual) => actual + 1)}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && !error && (
        <HistorialPaciente atenciones={atenciones} entradas={historia} />
      )}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import RecetaDetalleModal from '../../components/recetas/RecetaDetalleModal.jsx'
import RecetasLista from '../../components/recetas/RecetasLista.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { usePerfil } from '../../hooks/usePerfil.js'
import { listarRecetasPorPaciente } from '../../services/recetasService.js'

export default function PacienteRecetas() {
  const { perfil, cargando: cargandoPerfil, error: errorPerfil, recargar } =
    usePerfil()
  const [recetas, setRecetas] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [recetaSeleccionada, setRecetaSeleccionada] = useState(null)

  useEffect(() => {
    if (!perfil?.pacienteId) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarRecetas() {
      setCargando(true)
      setError('')

      try {
        const data = await listarRecetasPorPaciente(perfil.pacienteId, {
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          setRecetas(Array.isArray(data) ? data : [])
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setRecetas([])
          setError(
            requestError?.message || 'No se pudieron cargar tus recetas.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarRecetas()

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
        <h1>Mis recetas</h1>
        <p className="page-subtitle">
          Consultá las recetas emitidas por tus médicos y el detalle de cada
          medicamento.
        </p>
      </header>

      <Link className="perfil-link" to="/paciente">
        Volver al inicio
      </Link>

      {cargando && <LoadingState mensaje="Cargando tus recetas..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar las recetas">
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
        <RecetasLista
          recetas={recetas}
          onVerDetalle={setRecetaSeleccionada}
        />
      )}

      {recetaSeleccionada && (
        <RecetaDetalleModal
          receta={recetaSeleccionada}
          onClose={() => setRecetaSeleccionada(null)}
        />
      )}
    </section>
  )
}

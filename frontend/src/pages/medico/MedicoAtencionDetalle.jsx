import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import AgregarEntradaHistoria from '../../components/atenciones/AgregarEntradaHistoria.jsx'
import CerrarAtencionModal from '../../components/atenciones/CerrarAtencionModal.jsx'
import EstadoAtencionBadge from '../../components/atenciones/EstadoAtencionBadge.jsx'
import TurnoEstadoBadge from '../../components/atenciones/TurnoEstadoBadge.jsx'
import RecetaDetalleModal from '../../components/recetas/RecetaDetalleModal.jsx'
import RecetaFormModal from '../../components/recetas/RecetaFormModal.jsx'
import RecetasLista from '../../components/recetas/RecetasLista.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import {
  ESTADO_ATENCION,
  ESTADO_TURNO,
  cerrarAtencion,
  getEstadoTurnoNombre,
  normalizarEstadoAtencion,
  obtenerAtencionPorId,
} from '../../services/atencionesService.js'
import {
  agregarEntradaHistoria,
  listarHistoriaPorAtencion,
} from '../../services/historiaClinicaService.js'
import {
  crearReceta,
  listarRecetasPorMedico,
} from '../../services/recetasService.js'
import {
  formatFechaHoraLocal,
  obtenerTurnoPorId,
} from '../../services/turnosService.js'

export default function MedicoAtencionDetalle() {
  const { id } = useParams()
  const [atencion, setAtencion] = useState(null)
  const [turno, setTurno] = useState(null)
  const [recetas, setRecetas] = useState([])
  const [historiaAtencion, setHistoriaAtencion] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [exito, setExito] = useState('')
  const [accionError, setAccionError] = useState('')
  const [guardandoHistoria, setGuardandoHistoria] = useState(false)
  const [modalCierre, setModalCierre] = useState(false)
  const [cerrando, setCerrando] = useState(false)
  const [modalReceta, setModalReceta] = useState(false)
  const [creandoReceta, setCreandoReceta] = useState(false)
  const [modalError, setModalError] = useState('')
  const [recetaSeleccionada, setRecetaSeleccionada] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarDetalle() {
      setCargando(true)
      setError('')

      try {
        const atencionData = await obtenerAtencionPorId(id, {
          signal: controller.signal,
        })

        const [turnoData, recetasData, historiaData] = await Promise.all([
          obtenerTurnoPorId(atencionData.turnoId, {
            signal: controller.signal,
          }),
          listarRecetasPorMedico(atencionData.medicoId, {
            signal: controller.signal,
          }),
          listarHistoriaPorAtencion(atencionData.id, {
            signal: controller.signal,
          }),
        ])

        if (!controller.signal.aborted) {
          setAtencion(atencionData)
          setTurno(turnoData)
          setRecetas(Array.isArray(recetasData) ? recetasData : [])
          setHistoriaAtencion(Array.isArray(historiaData) ? historiaData : [])
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setAtencion(null)
          setTurno(null)
          setRecetas([])
          setHistoriaAtencion([])
          setError(
            requestError?.message ||
              'No se pudo cargar la atención médica.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarDetalle()

    return () => {
      controller.abort()
    }
  }, [id, recarga])

  const estadoAtencion = normalizarEstadoAtencion(atencion?.estado)
  const estadoTurno = getEstadoTurnoNombre(turno?.estado)

  const recetasDeAtencion = useMemo(() => {
    if (!atencion) {
      return []
    }

    return recetas.filter(
      (receta) => receta.atencionMedicaId === atencion.id,
    )
  }, [atencion, recetas])

  const puedeAgregarHistoria =
    Boolean(atencion) && estadoAtencion === ESTADO_ATENCION.EN_CURSO
  const puedeCerrar =
    Boolean(atencion) &&
    estadoAtencion === ESTADO_ATENCION.EN_CURSO &&
    estadoTurno === ESTADO_TURNO.ATENDIDO
  const puedeEmitirReceta =
    Boolean(atencion) && estadoAtencion !== ESTADO_ATENCION.CANCELADA

  const handleGuardarHistoria = async (contenido) => {
    setGuardandoHistoria(true)
    setAccionError('')
    setExito('')

    try {
      const entrada = await agregarEntradaHistoria(atencion.id, {
        contenido,
      })
      setHistoriaAtencion((actual) => [entrada, ...actual])
      setExito('La entrada de historia clínica se agregó correctamente.')
      return true
    } catch (requestError) {
      setAccionError(
        requestError?.message ||
          'No se pudo agregar la entrada de historia clínica.',
      )
      return false
    } finally {
      setGuardandoHistoria(false)
    }
  }

  const handleCerrarAtencion = async (datos) => {
    setCerrando(true)
    setModalError('')
    setAccionError('')
    setExito('')

    try {
      const actualizada = await cerrarAtencion(atencion.id, datos)
      setAtencion(actualizada)
      setModalCierre(false)
      setExito('La atención se cerró correctamente.')
    } catch (requestError) {
      setModalError(
        requestError?.message || 'No se pudo cerrar la atención.',
      )
    } finally {
      setCerrando(false)
    }
  }

  const handleCrearReceta = async (datos) => {
    setCreandoReceta(true)
    setModalError('')

    try {
      const creada = await crearReceta(datos)
      setRecetas((actual) => [creada, ...actual])
      setModalReceta(false)
      setExito('La receta se emitió correctamente.')
    } catch (requestError) {
      setModalError(
        requestError?.message || 'No se pudo emitir la receta.',
      )
    } finally {
      setCreandoReceta(false)
    }
  }

  if (cargando) {
    return <LoadingState mensaje="Cargando la atención médica..." />
  }

  if (error) {
    return (
      <section className="page">
        <Alert variant="error" title="No se pudo cargar la atención">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={() => setRecarga((actual) => actual + 1)}
          >
            Reintentar
          </button>
        </Alert>
        <Link className="perfil-link" to="/medico/atenciones">
          Volver a mis atenciones
        </Link>
      </section>
    )
  }

  if (!atencion) {
    return null
  }

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Atención médica</p>
        <h1>Atención #{atencion.id}</h1>
        <p className="page-subtitle">
          {atencion.pacienteNombreCompleto} ·{' '}
          {atencion.medicoNombreCompleto}
        </p>
      </header>

      <Link className="perfil-link" to="/medico/atenciones">
        Volver a mis atenciones
      </Link>

      {exito && <Alert variant="success">{exito}</Alert>}
      {accionError && <Alert variant="error">{accionError}</Alert>}

      <article className="clinica-card">
        <header className="clinica-card-header">
          <h2>Resumen de la atención</h2>
          <EstadoAtencionBadge estado={atencion.estado} />
        </header>

        <div className="perfil-summary">
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Paciente</span>
            <span className="perfil-summary-value">
              {atencion.pacienteNombreCompleto}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Médico</span>
            <span className="perfil-summary-value">
              {atencion.medicoNombreCompleto}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Fecha de creación</span>
            <span className="perfil-summary-value">
              {formatFechaHoraLocal(atencion.fechaCreacion)}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Fecha de cierre</span>
            <span className="perfil-summary-value">
              {atencion.fechaCierre
                ? formatFechaHoraLocal(atencion.fechaCierre)
                : 'Atención abierta'}
            </span>
          </div>
        </div>

        <div className="clinica-detail-grid">
          <div>
            <h3>Diagnóstico</h3>
            <p>{atencion.diagnostico}</p>
          </div>
          <div>
            <h3>Tratamiento</h3>
            <p>{atencion.tratamiento || 'Sin registrar'}</p>
          </div>
        </div>

        {atencion.observacionesCierre && (
          <p>
            <strong>Observaciones de cierre:</strong>{' '}
            {atencion.observacionesCierre}
          </p>
        )}
      </article>

      {turno && (
        <article className="clinica-card">
          <header className="clinica-card-header">
            <div>
              <h2>Turno asociado</h2>
              <p className="clinica-muted clinica-small">
                {formatFechaHoraLocal(turno.fechaHoraInicio)} ·{' '}
                {turno.especialidadNombre}
              </p>
            </div>
            <TurnoEstadoBadge estado={turno.estado} />
          </header>

          {!puedeCerrar && estadoAtencion === ESTADO_ATENCION.EN_CURSO && (
            <Alert variant="warning">
              Para cerrar la atención el turno debe estar en estado{' '}
              <strong>Atendido</strong>. Actualizalo desde{' '}
              <Link to="/medico/atenciones">Mis turnos</Link>.
            </Alert>
          )}

          {estadoAtencion === ESTADO_ATENCION.EN_CURSO && (
            <div className="clinica-form-actions">
              <button
                type="button"
                className="perfil-button clinica-button--danger"
                onClick={() => {
                  setModalError('')
                  setModalCierre(true)
                }}
                disabled={!puedeCerrar}
              >
                Cerrar atención
              </button>
            </div>
          )}
        </article>
      )}

      <section className="clinica-card">
        <header className="clinica-card-header">
          <h2>Historia clínica</h2>
        </header>

        {puedeAgregarHistoria ? (
          <AgregarEntradaHistoria
            onGuardar={handleGuardarHistoria}
            enviando={guardandoHistoria}
          />
        ) : (
          <Alert variant="warning">
            {estadoAtencion === ESTADO_ATENCION.CERRADA
              ? 'La atención está cerrada y no admite nuevas entradas de historia.'
              : 'La atención no admite nuevas entradas de historia en su estado actual.'}
          </Alert>
        )}

        {historiaAtencion.length === 0 ? (
          <p className="clinica-muted">
            Todavía no hay entradas de historia para esta atención.
          </p>
        ) : (
          <ol className="clinica-timeline">
            {historiaAtencion.map((entrada) => (
              <li className="clinica-timeline-item" key={entrada.id}>
                <span className="clinica-timeline-date">
                  {formatFechaHoraLocal(entrada.fechaCreacion)}
                </span>
                <p>{entrada.contenido}</p>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="clinica-card">
        <header className="clinica-card-header">
          <div>
            <h2>Recetas de esta atención</h2>
            <p className="clinica-muted clinica-small">
              {recetasDeAtencion.length} receta
              {recetasDeAtencion.length === 1 ? '' : 's'} emitida
              {recetasDeAtencion.length === 1 ? '' : 's'}
            </p>
          </div>

          {puedeEmitirReceta && (
            <button
              type="button"
              className="perfil-button perfil-button--primary"
              onClick={() => {
                setModalError('')
                setModalReceta(true)
              }}
            >
              Emitir receta
            </button>
          )}
        </header>

        {!puedeEmitirReceta && (
          <Alert variant="warning">
            No se puede emitir una receta para una atención cancelada.
          </Alert>
        )}

        <RecetasLista
          recetas={recetasDeAtencion}
          onVerDetalle={setRecetaSeleccionada}
        />
      </section>

      {modalCierre && (
        <CerrarAtencionModal
          atencion={atencion}
          onClose={() => setModalCierre(false)}
          onConfirm={handleCerrarAtencion}
          cargando={cerrando}
          error={modalError}
        />
      )}

      {modalReceta && (
        <RecetaFormModal
          atencion={atencion}
          onClose={() => setModalReceta(false)}
          onConfirm={handleCrearReceta}
          cargando={creandoReceta}
          error={modalError}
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

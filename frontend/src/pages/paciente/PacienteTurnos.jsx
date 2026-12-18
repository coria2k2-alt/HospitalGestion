import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import EstadoTurnoBadge from '../../components/turnos/EstadoTurnoBadge.jsx'
import CancelarTurnoModal from '../../components/turnos/CancelarTurnoModal.jsx'
import ReprogramarTurnoModal from '../../components/turnos/ReprogramarTurnoModal.jsx'
import { puedeCancelarTurno } from '../../components/turnos/cancelacionTurno.js'
import { useCancelarTurno } from '../../hooks/useCancelarTurno.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import {
  obtenerTurnosPorPaciente,
  reprogramarTurno,
  formatFechaHoraLocal,
  ESTADO_TURNO,
  normalizarEstadoTurno,
} from '../../services/turnosService.js'

export function PacienteTurnos() {
  const location = useLocation()
  const navigate = useNavigate()
  const [avisoTurnoCreado] = useState(
    () => location.state?.turnoCreado ?? null,
  )
  const {
    perfil,
    cargando: cargandoPerfil,
    error: errorPerfil,
    recargar: recargarPerfil,
  } = usePerfil()
  const [turnos, setTurnos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [recarga, setRecarga] = useState(0)
  const [mensajeExito, setMensajeExito] = useState(null)

  const [turnoAReprogramar, setTurnoAReprogramar] = useState(null)
  const [accionCargando, setAccionCargando] = useState(false)
  const [modalError, setModalError] = useState(null)

  useEffect(() => {
    if (location.state?.turnoCreado) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    if (!perfil?.pacienteId) {
      return undefined
    }

    const controller = new AbortController()
    const pacienteId = perfil.pacienteId

    async function cargarTurnos() {
      try {
        const data = await obtenerTurnosPorPaciente(pacienteId, {
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          setTurnos(Array.isArray(data) ? data : [])
          setError(null)
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setTurnos([])
          setError(err?.message || 'Error al cargar los turnos.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarTurnos()

    return () => {
      controller.abort()
    }
  }, [perfil?.pacienteId, recarga])

  const handleReintentar = () => {
    setCargando(true)
    setError(null)
    setRecarga((actual) => actual + 1)
  }

  const actualizarTurno = (actualizado) => {
    if (actualizado?.id) {
      setTurnos((actual) =>
        actual.map((turno) =>
          turno.id === actualizado.id ? actualizado : turno,
        ),
      )
      return
    }

    setCargando(true)
    setRecarga((actual) => actual + 1)
  }

  const {
    turno: turnoACancelar,
    cargando: cancelando,
    error: errorCancelacion,
    abrir: abrirCancelar,
    cerrar: cerrarCancelar,
    confirmar: confirmarCancelacion,
  } = useCancelarTurno({
    onCancelado: (actualizado) => {
      actualizarTurno(actualizado)
      setMensajeExito('El turno ha sido cancelado con éxito.')
    },
    onRecargar: () => setRecarga((actual) => actual + 1),
  })

  const handleAbrirCancelar = (turno) => {
    setMensajeExito(null)
    abrirCancelar(turno)
  }

  const abrirReprogramar = (turno) => {
    setMensajeExito(null)
    setModalError(null)
    setTurnoAReprogramar(turno)
  }

  const cerrarReprogramar = () => {
    setTurnoAReprogramar(null)
    setModalError(null)
    setMensajeExito(null)
  }

  const handleReprogramarConfirm = async (nuevaFechaHoraInicio) => {
    if (!turnoAReprogramar) return

    try {
      setAccionCargando(true)
      setModalError(null)
      setMensajeExito(null)
      const actualizado = await reprogramarTurno(turnoAReprogramar.id, {
        nuevaFechaHoraInicio,
      })
      actualizarTurno(actualizado)
      setMensajeExito('El turno ha sido reprogramado con éxito.')
      setTurnoAReprogramar(null)
    } catch (err) {
      setModalError(err?.message || 'Error al reprogramar el turno.')
    } finally {
      setAccionCargando(false)
    }
  }

  if (cargandoPerfil) {
    return (
      <section className="page">
        <LoadingState mensaje="Cargando información del paciente..." />
      </section>
    )
  }

  if (errorPerfil) {
    return (
      <section className="page">
        <Alert variant="error" title="No se pudo cargar tu perfil">
          {errorPerfil}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargarPerfil}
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
      </section>
    )
  }

  return (
    <section className="page">
      <header className="page-header page-header--row">
        <div>
          <p className="page-eyebrow">Portal del paciente</p>
          <h1>Mis turnos médicos</h1>
          <p className="page-subtitle">
            Consulta, reprogramá o cancelá tus citas agendadas.
          </p>
        </div>
        <Link
          to="/paciente/turnos/nuevo"
          className="perfil-button perfil-button--primary"
        >
          + Solicitar nuevo turno
        </Link>
      </header>

      <Link className="perfil-link" to="/paciente">
        Volver al inicio
      </Link>

      {avisoTurnoCreado && (
        <Alert variant="success" title="Turno reservado con éxito">
          Reservaste un turno de {avisoTurnoCreado.especialidadNombre} con{' '}
          {avisoTurnoCreado.medicoNombreCompleto} para el{' '}
          {formatFechaHoraLocal(avisoTurnoCreado.fechaHoraInicio)}.
        </Alert>
      )}

      {mensajeExito && <Alert variant="success">{mensajeExito}</Alert>}

      {cargando ? (
        <LoadingState mensaje="Cargando mis turnos..." />
      ) : error ? (
        <Alert variant="error" title="No se pudieron cargar los turnos">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={handleReintentar}
          >
            Reintentar
          </button>
        </Alert>
      ) : turnos.length === 0 ? (
        <div className="clinica-empty">
          <p>No tenés turnos agendados en este momento.</p>
          <Link
            to="/paciente/turnos/nuevo"
            className="perfil-button perfil-button--primary clinica-button--small"
          >
            Reservar mi primer turno
          </Link>
        </div>
      ) : (
        <div className="clinica-table-wrapper">
          <table className="clinica-table">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Especialidad</th>
                <th>Médico</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((turno) => {
                const estado = normalizarEstadoTurno(turno.estado)
                const esActivo =
                  estado === ESTADO_TURNO.RESERVADO ||
                  estado === ESTADO_TURNO.CONFIRMADO
                const puedeCancelar = puedeCancelarTurno(turno)

                return (
                  <tr key={turno.id}>
                    <td>
                      <strong>
                        {formatFechaHoraLocal(turno.fechaHoraInicio)}
                      </strong>
                    </td>
                    <td>{turno.especialidadNombre}</td>
                    <td>{turno.medicoNombreCompleto}</td>
                    <td>{turno.motivoConsulta || '-'}</td>
                    <td>
                      <EstadoTurnoBadge estado={turno.estado} />
                    </td>
                    <td>
                      {esActivo ? (
                        <div className="clinica-actions">
                          <button
                            type="button"
                            className="perfil-button perfil-button--ghost clinica-button--small"
                            onClick={() => abrirReprogramar(turno)}
                          >
                            Reprogramar
                          </button>
                          {puedeCancelar && (
                            <button
                              type="button"
                              className="perfil-button clinica-button--danger clinica-button--small"
                              onClick={() => handleAbrirCancelar(turno)}
                            >
                              Cancelar
                            </button>
                          )}
                        </div>
                      ) : (
                        <span className="clinica-muted clinica-small">
                          Sin acciones
                        </span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {turnoACancelar && (
        <CancelarTurnoModal
          turno={turnoACancelar}
          isOpen
          onClose={cerrarCancelar}
          onConfirm={confirmarCancelacion}
          cargando={cancelando}
          error={errorCancelacion?.mensaje ?? null}
          errorVariant={errorCancelacion?.status === 409 ? 'warning' : 'error'}
        />
      )}

      {turnoAReprogramar && (
        <ReprogramarTurnoModal
          turno={turnoAReprogramar}
          isOpen
          onClose={cerrarReprogramar}
          onConfirm={handleReprogramarConfirm}
          cargando={accionCargando}
          error={modalError}
        />
      )}
    </section>
  )
}

export default PacienteTurnos

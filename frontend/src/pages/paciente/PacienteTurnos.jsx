import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import EstadoTurnoBadge from '../../components/turnos/EstadoTurnoBadge.jsx'
import CancelarTurnoModal from '../../components/turnos/CancelarTurnoModal.jsx'
import ReprogramarTurnoModal from '../../components/turnos/ReprogramarTurnoModal.jsx'
import { puedeCancelarTurno } from '../../components/turnos/cancelacionTurno.js'
import { useCancelarTurno } from '../../hooks/useCancelarTurno.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import { useRefrescoManual } from '../../hooks/useRefrescoManual.js'
import {
  obtenerTurnosPorPaciente,
  reprogramarTurno,
  formatFechaHoraLocal,
  formatHoraLocal,
  getEstadoTurnoInfo,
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
  const [errorRefresco, setErrorRefresco] = useState(null)
  const [mensajeExito, setMensajeExito] = useState(null)
  const haCargadoRef = useRef(false)

  const {
    recarga,
    actualizando,
    ultimaActualizacion,
    solicitar: solicitarRefresco,
    finalizar: finalizarRefresco,
  } = useRefrescoManual()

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
      if (!haCargadoRef.current) {
        setCargando(true)
      }

      try {
        const data = await obtenerTurnosPorPaciente(pacienteId, {
          signal: controller.signal,
        })

        if (controller.signal.aborted) {
          return
        }

        setTurnos(Array.isArray(data) ? data : [])
        setError(null)
        setErrorRefresco(null)
        haCargadoRef.current = true
        finalizarRefresco(true)
      } catch (err) {
        if (err?.name === 'AbortError' || controller.signal.aborted) {
          return
        }

        if (!haCargadoRef.current) {
          setTurnos([])
          setError(err?.message || 'Error al cargar los turnos.')
        } else {
          setErrorRefresco(
            err?.message || 'No se pudieron actualizar los turnos.',
          )
        }

        finalizarRefresco(false)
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
  }, [perfil?.pacienteId, recarga, finalizarRefresco])

  const handleActualizar = () => {
    setError(null)
    setErrorRefresco(null)

    if (!haCargadoRef.current) {
      setCargando(true)
    }

    solicitarRefresco()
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

    solicitarRefresco()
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
    onRecargar: () => solicitarRefresco(),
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
        <div className="turnos-page-actions">
          <button
            type="button"
            className="perfil-button"
            onClick={handleActualizar}
            disabled={actualizando}
          >
            {actualizando ? 'Actualizando...' : 'Actualizar'}
          </button>
          <Link
            to="/paciente/turnos/nuevo"
            className="perfil-button perfil-button--primary"
          >
            + Solicitar nuevo turno
          </Link>
        </div>
      </header>

      <Link className="perfil-link" to="/paciente">
        Volver al inicio
      </Link>

      <p
        className="turnos-refresh-status"
        role="status"
        aria-live="polite"
      >
        {actualizando
          ? 'Actualizando turnos...'
          : ultimaActualizacion
            ? `Última actualización: ${formatHoraLocal(ultimaActualizacion.toISOString())}`
            : ''}
      </p>

      {avisoTurnoCreado && (
        <Alert variant="success" title="Turno reservado con éxito">
          Reservaste un turno de {avisoTurnoCreado.especialidadNombre} con{' '}
          {avisoTurnoCreado.medicoNombreCompleto} para el{' '}
          {formatFechaHoraLocal(avisoTurnoCreado.fechaHoraInicio)}.
        </Alert>
      )}

      {mensajeExito && <Alert variant="success">{mensajeExito}</Alert>}

      {errorRefresco && !cargando && !error && (
        <Alert variant="warning" title="No se pudieron actualizar los turnos">
          {errorRefresco}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={handleActualizar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {cargando ? (
        <LoadingState mensaje="Cargando mis turnos..." />
      ) : error ? (
        <Alert variant="error" title="No se pudieron cargar los turnos">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={handleActualizar}
          >
            Reintentar
          </button>
        </Alert>
      ) : turnos.length === 0 ? (
        <EmptyState
          titulo="Todavía no tenés turnos agendados"
          descripcion="Cuando reserves un turno, va a aparecer acá con su estado y las acciones disponibles."
          accion={
            <Link
              to="/paciente/turnos/nuevo"
              className="perfil-button perfil-button--primary clinica-button--small"
            >
              Reservar mi primer turno
            </Link>
          }
        />
      ) : (
        <div
          className="clinica-table-wrapper"
          aria-busy={actualizando}
        >
          <table className="clinica-table">
            <caption className="clinica-sr-only">
              Mis turnos médicos
            </caption>
            <thead>
              <tr>
                <th scope="col">Fecha y hora</th>
                <th scope="col">Especialidad</th>
                <th scope="col">Médico</th>
                <th scope="col">Motivo</th>
                <th scope="col">Estado</th>
                <th scope="col">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((turno) => {
                const info = getEstadoTurnoInfo(turno.estado)
                const puedeCancelar = puedeCancelarTurno(turno)

                return (
                  <tr
                    key={turno.id}
                    className={`turno-row ${info.esActivo ? 'turno-row--activo' : 'turno-row--finalizado'}`}
                    data-estado={info.nombre}
                  >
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
                      {info.esActivo ? (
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
                          {info.esFinal
                            ? 'Turno finalizado'
                            : 'Sin acciones'}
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

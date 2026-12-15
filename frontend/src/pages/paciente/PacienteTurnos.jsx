import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import EstadoTurnoBadge from '../../components/turnos/EstadoTurnoBadge.jsx'
import CancelarTurnoModal from '../../components/turnos/CancelarTurnoModal.jsx'
import ReprogramarTurnoModal from '../../components/turnos/ReprogramarTurnoModal.jsx'
import { usePerfil } from '../../hooks/usePerfil.js'
import {
  obtenerTurnosPorPaciente,
  cancelarTurno,
  reprogramarTurno,
  formatFechaHoraLocal,
  ESTADO_TURNO,
} from '../../services/turnosService.js'

export function PacienteTurnos() {
  const { perfil, cargando: cargandoPerfil, error: errorPerfil } = usePerfil()
  const [turnos, setTurnos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState(null)
  const [mensajeExito, setMensajeExito] = useState(null)

  // Modales
  const [turnoACancelar, setTurnoACancelar] = useState(null)
  const [turnoAReprogramar, setTurnoAReprogramar] = useState(null)
  const [accionCargando, setAccionCargando] = useState(false)
  const [modalError, setModalError] = useState(null)

  const cargarTurnos = useCallback(async (pacienteId, signal) => {
    try {
      setCargando(true)
      setError(null)
      const data = await obtenerTurnosPorPaciente(pacienteId, { signal })
      setTurnos(data)
    } catch (err) {
      if (err.name !== 'AbortError') {
        setError(err.message || 'Error al cargar los turnos.')
      }
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    if (!perfil?.pacienteId) return undefined

    const controller = new AbortController()
    cargarTurnos(perfil.pacienteId, controller.signal)

    return () => {
      controller.abort()
    }
  }, [perfil?.pacienteId, cargarTurnos])

  const handleCancelarConfirm = async (motivo) => {
    if (!turnoACancelar) return
    try {
      setAccionCargando(true)
      setModalError(null)
      await cancelarTurno(turnoACancelar.id, { motivo })
      setMensajeExito('El turno ha sido cancelado con éxito.')
      setTurnoACancelar(null)
      if (perfil?.pacienteId) {
        await cargarTurnos(perfil.pacienteId)
      }
    } catch (err) {
      setModalError(err.message || 'Error al cancelar el turno.')
    } finally {
      setAccionCargando(false)
    }
  }

  const handleReprogramarConfirm = async (nuevaFechaHoraInicio) => {
    if (!turnoAReprogramar) return
    try {
      setAccionCargando(true)
      setModalError(null)
      await reprogramarTurno(turnoAReprogramar.id, { nuevaFechaHoraInicio })
      setMensajeExito('El turno ha sido reprogramado con éxito.')
      setTurnoAReprogramar(null)
      if (perfil?.pacienteId) {
        await cargarTurnos(perfil.pacienteId)
      }
    } catch (err) {
      setModalError(err.message || 'Error al reprogramar el turno.')
    } finally {
      setAccionCargando(false)
    }
  }

  if (cargandoPerfil) {
    return <LoadingState mensaje="Cargando información del paciente..." />
  }

  if (errorPerfil) {
    return <Alert type="danger">{errorPerfil}</Alert>
  }

  if (!perfil?.pacienteId) {
    return (
      <Alert type="warning">
        No se encontró un perfil de paciente asociado a esta cuenta.
      </Alert>
    )
  }

  return (
    <div className="turnos-container">
      <header className="page-header flex-between">
        <div>
          <h2>Mis Turnos Médicos</h2>
          <p className="subtitle">Consulta, reprogramá o cancelá tus citas agendadas.</p>
        </div>
        <Link to="/paciente/turnos/nuevo" className="btn btn-primary">
          + Solicitar Nuevo Turno
        </Link>
      </header>

      {mensajeExito && (
        <Alert type="success" onClose={() => setMensajeExito(null)}>
          {mensajeExito}
        </Alert>
      )}

      {error && <Alert type="danger">{error}</Alert>}

      {cargando ? (
        <LoadingState mensaje="Cargando mis turnos..." />
      ) : turnos.length === 0 ? (
        <div className="empty-state">
          <p>No tenés turnos agendados en este momento.</p>
          <Link to="/paciente/turnos/nuevo" className="btn btn-primary btn-sm">
            Reservar mi primer turno
          </Link>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table">
            <thead>
              <tr>
                <th>Fecha y Hora</th>
                <th>Especialidad</th>
                <th>Médico</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {turnos.map((t) => {
                const esActivo =
                  t.estado === ESTADO_TURNO.RESERVADO ||
                  t.estado === ESTADO_TURNO.CONFIRMADO

                return (
                  <tr key={t.id}>
                    <td>
                      <strong>{formatFechaHoraLocal(t.fechaHoraInicio)}</strong>
                    </td>
                    <td>{t.especialidadNombre}</td>
                    <td>{t.medicoNombreCompleto}</td>
                    <td>{t.motivoConsulta || '-'}</td>
                    <td>
                      <EstadoTurnoBadge estado={t.estado} />
                    </td>
                    <td>
                      {esActivo ? (
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => {
                              setModalError(null)
                              setTurnoAReprogramar(t)
                            }}
                          >
                            Reprogramar
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger-outline"
                            onClick={() => {
                              setModalError(null)
                              setTurnoACancelar(t)
                            }}
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <span className="text-muted small">Sin acciones</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modales */}
      <CancelarTurnoModal
        turno={turnoACancelar}
        isOpen={Boolean(turnoACancelar)}
        onClose={() => setTurnoACancelar(null)}
        onConfirm={handleCancelarConfirm}
        cargando={accionCargando}
        error={modalError}
      />

      <ReprogramarTurnoModal
        turno={turnoAReprogramar}
        isOpen={Boolean(turnoAReprogramar)}
        onClose={() => setTurnoAReprogramar(null)}
        onConfirm={handleReprogramarConfirm}
        cargando={accionCargando}
        error={modalError}
      />
    </div>
  )
}

export default PacienteTurnos

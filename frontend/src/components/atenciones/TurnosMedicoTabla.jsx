import TurnoEstadoBadge from './TurnoEstadoBadge.jsx'
import { puedeCancelarTurno } from '../turnos/cancelacionTurno.js'
import {
  ESTADO_TURNO,
  getEstadoTurnoNombre,
} from '../../services/atencionesService.js'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function TurnosMedicoTabla({
  turnos,
  atencionesPorTurno,
  onConfirmar,
  onAtender,
  onCancelar,
  onRegistrarAtencion,
  onVerAtencion,
  procesandoId,
}) {
  if (turnos.length === 0) {
    return (
      <div className="clinica-empty">
        <p>No tenés turnos registrados en tu agenda.</p>
      </div>
    )
  }

  return (
    <div className="clinica-table-wrapper">
      <table className="clinica-table">
        <thead>
          <tr>
            <th>Fecha y hora</th>
            <th>Paciente</th>
            <th>Especialidad</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {turnos.map((turno) => {
            const estado = getEstadoTurnoNombre(turno.estado)
            const atencion = atencionesPorTurno.get(turno.id)
            const procesando = procesandoId === turno.id

            return (
              <tr key={turno.id}>
                <td>
                  <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
                </td>
                <td>{turno.pacienteNombreCompleto}</td>
                <td>{turno.especialidadNombre}</td>
                <td>
                  <TurnoEstadoBadge estado={turno.estado} />
                </td>
                <td>
                  <div className="clinica-actions">
                    {atencion && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--ghost clinica-button--small"
                        onClick={() => onVerAtencion(atencion)}
                      >
                        Ver atención
                      </button>
                    )}

                    {!atencion && estado === ESTADO_TURNO.RESERVADO && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--ghost clinica-button--small"
                        onClick={() => onConfirmar(turno)}
                        disabled={procesando}
                      >
                        {procesando ? 'Confirmando...' : 'Confirmar'}
                      </button>
                    )}

                    {!atencion && estado === ESTADO_TURNO.CONFIRMADO && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--ghost clinica-button--small"
                        onClick={() => onAtender(turno)}
                        disabled={procesando}
                      >
                        {procesando ? 'Actualizando...' : 'Marcar atendido'}
                      </button>
                    )}

                    {!atencion && puedeCancelarTurno(turno) && onCancelar && (
                      <button
                        type="button"
                        className="perfil-button clinica-button--danger clinica-button--small"
                        onClick={() => onCancelar(turno)}
                        disabled={procesando}
                      >
                        Cancelar
                      </button>
                    )}

                    {!atencion && estado === ESTADO_TURNO.ATENDIDO && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--primary clinica-button--small"
                        onClick={() => onRegistrarAtencion(turno)}
                      >
                        Registrar atención
                      </button>
                    )}

                    {!atencion &&
                      estado !== ESTADO_TURNO.RESERVADO &&
                      estado !== ESTADO_TURNO.CONFIRMADO &&
                      estado !== ESTADO_TURNO.ATENDIDO && (
                        <span className="clinica-muted clinica-small">
                          Sin acciones
                        </span>
                      )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

import EstadoTurnoBadge from '../turnos/EstadoTurnoBadge.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import { puedeCancelarTurno } from '../turnos/cancelacionTurno.js'
import {
  ESTADO_TURNO,
  getEstadoTurnoInfo,
  normalizarEstadoTurno,
  formatFechaHoraLocal,
} from '../../services/turnosService.js'

export default function TurnosMedicoTabla({
  turnos,
  atencionesPorTurno,
  onConfirmar,
  onAtender,
  onCancelar,
  onRegistrarAtencion,
  onVerAtencion,
  onActualizar,
  actualizando = false,
  procesandoId,
}) {
  if (turnos.length === 0) {
    return (
      <EmptyState
        titulo="No hay turnos en tu agenda"
        descripcion="Cuando un paciente reserve un turno, va a aparecer acá para confirmarlo, cancelarlo o registrar la atención."
        accion={
          onActualizar ? (
            <button
              type="button"
              className="perfil-button"
              onClick={onActualizar}
              disabled={actualizando}
            >
              {actualizando ? 'Actualizando...' : 'Actualizar agenda'}
            </button>
          ) : null
        }
      />
    )
  }

  return (
    <div
      className="clinica-table-wrapper"
      aria-busy={actualizando}
    >
      <table className="clinica-table">
        <caption className="clinica-sr-only">
          Turnos de la agenda médica
        </caption>
        <thead>
          <tr>
            <th scope="col">Fecha y hora</th>
            <th scope="col">Paciente</th>
            <th scope="col">Especialidad</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {turnos.map((turno) => {
            const info = getEstadoTurnoInfo(turno.estado)
            const estado = normalizarEstadoTurno(turno.estado)
            const atencion = atencionesPorTurno.get(turno.id)
            const procesando = procesandoId === turno.id

            return (
              <tr
                key={turno.id}
                className={`turno-row ${info.esActivo ? 'turno-row--activo' : 'turno-row--finalizado'}`}
                data-estado={info.nombre}
              >
                <td>
                  <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
                </td>
                <td>{turno.pacienteNombreCompleto}</td>
                <td>{turno.especialidadNombre}</td>
                <td>
                  <EstadoTurnoBadge estado={turno.estado} />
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
                        disabled={procesando || actualizando}
                      >
                        {procesando ? 'Confirmando...' : 'Confirmar'}
                      </button>
                    )}

                    {!atencion && estado === ESTADO_TURNO.CONFIRMADO && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--ghost clinica-button--small"
                        onClick={() => onAtender(turno)}
                        disabled={procesando || actualizando}
                      >
                        {procesando ? 'Actualizando...' : 'Marcar atendido'}
                      </button>
                    )}

                    {!atencion && puedeCancelarTurno(turno) && onCancelar && (
                      <button
                        type="button"
                        className="perfil-button clinica-button--danger clinica-button--small"
                        onClick={() => onCancelar(turno)}
                        disabled={procesando || actualizando}
                      >
                        Cancelar
                      </button>
                    )}

                    {!atencion && estado === ESTADO_TURNO.ATENDIDO && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--primary clinica-button--small"
                        onClick={() => onRegistrarAtencion(turno)}
                        disabled={actualizando}
                      >
                        Registrar atención
                      </button>
                    )}

                    {!atencion &&
                      estado !== ESTADO_TURNO.RESERVADO &&
                      estado !== ESTADO_TURNO.CONFIRMADO &&
                      estado !== ESTADO_TURNO.ATENDIDO && (
                        <span className="clinica-muted clinica-small">
                          Turno finalizado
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

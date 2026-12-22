import EstadoTurnoBadge from '../turnos/EstadoTurnoBadge.jsx'
import { puedeCancelarTurno } from '../turnos/cancelacionTurno.js'
import {
  ESTADO_TURNO,
  formatFechaHoraLocal,
  getEstadoTurnoInfo,
  normalizarEstadoTurno,
} from '../../services/turnosService.js'

export default function AgendaTurnosTabla({
  turnos,
  procesandoId,
  actualizando = false,
  onConfirmar,
  onAtender,
  onAusente,
  onCancelar,
}) {
  return (
    <div className="clinica-table-wrapper" aria-busy={actualizando}>
      <table className="clinica-table">
        <caption className="clinica-sr-only">
          Turnos asignados en tu agenda médica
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
            const procesando = procesandoId === turno.id
            const accionesDeshabilitadas = procesando || actualizando

            return (
              <tr
                key={turno.id}
                className={`turno-row ${
                  info.esActivo ? 'turno-row--activo' : 'turno-row--finalizado'
                }`}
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
                    {estado === ESTADO_TURNO.RESERVADO && (
                      <button
                        type="button"
                        className="perfil-button perfil-button--ghost clinica-button--small"
                        onClick={() => onConfirmar(turno)}
                        disabled={accionesDeshabilitadas}
                      >
                        {procesando ? 'Confirmando...' : 'Confirmar'}
                      </button>
                    )}

                    {estado === ESTADO_TURNO.CONFIRMADO && (
                      <>
                        <button
                          type="button"
                          className="perfil-button perfil-button--ghost clinica-button--small"
                          onClick={() => onAtender(turno)}
                          disabled={accionesDeshabilitadas}
                        >
                          {procesando
                            ? 'Actualizando...'
                            : 'Marcar atendido'}
                        </button>
                        <button
                          type="button"
                          className="perfil-button perfil-button--ghost clinica-button--small"
                          onClick={() => onAusente(turno)}
                          disabled={accionesDeshabilitadas}
                        >
                          Marcar ausente
                        </button>
                      </>
                    )}

                    {puedeCancelarTurno(turno) && (
                      <button
                        type="button"
                        className="perfil-button clinica-button--danger clinica-button--small"
                        onClick={() => onCancelar(turno)}
                        disabled={accionesDeshabilitadas}
                      >
                        Cancelar
                      </button>
                    )}

                    {estado !== ESTADO_TURNO.RESERVADO &&
                      estado !== ESTADO_TURNO.CONFIRMADO && (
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

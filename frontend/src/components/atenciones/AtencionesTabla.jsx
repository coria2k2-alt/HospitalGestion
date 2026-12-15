import EstadoAtencionBadge from './EstadoAtencionBadge.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function AtencionesTabla({ atenciones, onVerAtencion }) {
  if (atenciones.length === 0) {
    return (
      <div className="clinica-empty">
        <p>Todavía no registraste atenciones.</p>
      </div>
    )
  }

  return (
    <div className="clinica-table-wrapper">
      <table className="clinica-table">
        <thead>
          <tr>
            <th>Fecha de creación</th>
            <th>Paciente</th>
            <th>Diagnóstico</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {atenciones.map((atencion) => (
            <tr key={atencion.id}>
              <td>{formatFechaHoraLocal(atencion.fechaCreacion)}</td>
              <td>{atencion.pacienteNombreCompleto}</td>
              <td className="clinica-cell-text">{atencion.diagnostico}</td>
              <td>
                <EstadoAtencionBadge estado={atencion.estado} />
              </td>
              <td>
                <button
                  type="button"
                  className="perfil-button perfil-button--ghost clinica-button--small"
                  onClick={() => onVerAtencion(atencion)}
                >
                  Ver detalle
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

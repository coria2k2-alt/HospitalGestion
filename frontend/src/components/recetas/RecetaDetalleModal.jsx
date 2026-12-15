import Modal from '../ui/Modal.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function RecetaDetalleModal({ receta, onClose }) {
  return (
    <Modal titulo={`Receta #${receta.id}`} onClose={onClose} ancho="wide">
      <div className="clinica-stack">
        <div className="perfil-summary">
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Paciente</span>
            <span className="perfil-summary-value">
              {receta.pacienteNombreCompleto}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Médico</span>
            <span className="perfil-summary-value">
              {receta.medicoNombreCompleto}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Fecha de emisión</span>
            <span className="perfil-summary-value">
              {formatFechaHoraLocal(receta.fechaEmision)}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Atención</span>
            <span className="perfil-summary-value">
              #{receta.atencionMedicaId}
            </span>
          </div>
        </div>

        {receta.indicacionesGenerales && (
          <p>
            <strong>Indicaciones generales:</strong>{' '}
            {receta.indicacionesGenerales}
          </p>
        )}

        <div className="clinica-table-wrapper">
          <table className="clinica-table">
            <thead>
              <tr>
                <th>Medicamento</th>
                <th>Dosis</th>
                <th>Frecuencia</th>
                <th>Duración</th>
                <th>Indicaciones</th>
              </tr>
            </thead>
            <tbody>
              {receta.items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.medicamento}</strong>
                  </td>
                  <td>{item.dosis || '-'}</td>
                  <td>{item.frecuencia || '-'}</td>
                  <td>{item.duracion || '-'}</td>
                  <td>{item.indicaciones || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="clinica-form-actions">
          <button
            type="button"
            className="perfil-button perfil-button--primary"
            onClick={onClose}
          >
            Cerrar
          </button>
        </div>
      </div>
    </Modal>
  )
}

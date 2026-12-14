import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export function CancelarTurnoModal({
  turno,
  isOpen,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
}) {
  const [motivo, setMotivo] = useState('')

  if (!isOpen || !turno) {
    return null
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm(motivo)
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-container">
        <header className="modal-header">
          <h3>Cancelar Turno</h3>
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            disabled={cargando}
            aria-label="Cerrar modal"
          >
            ×
          </button>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <Alert type="danger">{error}</Alert>}

            <p>
              ¿Estás seguro de que deseas cancelar el turno con el médico{' '}
              <strong>{turno.medicoNombreCompleto}</strong> previsto para el{' '}
              <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>?
            </p>

            <div className="form-group">
              <label htmlFor="motivoCancelacion">Motivo de cancelación (opcional):</label>
              <textarea
                id="motivoCancelacion"
                rows="3"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ingresá el motivo de la cancelación..."
                disabled={cargando}
              />
            </div>
          </div>

          <footer className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={cargando}
            >
              Volver
            </button>
            <button
              type="submit"
              className="btn btn-danger"
              disabled={cargando}
            >
              {cargando ? 'Cancelando...' : 'Confirmar Cancelación'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}

export default CancelarTurnoModal

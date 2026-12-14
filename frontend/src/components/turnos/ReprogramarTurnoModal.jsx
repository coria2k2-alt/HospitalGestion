import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export function ReprogramarTurnoModal({
  turno,
  isOpen,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
}) {
  const [nuevaFechaHora, setNuevaFechaHora] = useState('')

  if (!isOpen || !turno) {
    return null
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!nuevaFechaHora) return

    // Convert local datetime string to UTC ISO string for backend
    const dateObj = new Date(nuevaFechaHora)
    const isoString = dateObj.toISOString()

    onConfirm(isoString)
  }

  // Set minimum date to today/now formatted for datetime-local
  const now = new Date()
  const localIsoNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-container">
        <header className="modal-header">
          <h3>Reprogramar Turno</h3>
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
              Turno actual con el médico <strong>{turno.medicoNombreCompleto}</strong>:
              <br />
              <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
            </p>

            <div className="form-group">
              <label htmlFor="nuevaFechaHora">Nueva Fecha y Hora:</label>
              <input
                id="nuevaFechaHora"
                type="datetime-local"
                min={localIsoNow}
                value={nuevaFechaHora}
                onChange={(e) => setNuevaFechaHora(e.target.value)}
                required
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
              Cancelar
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={cargando || !nuevaFechaHora}
            >
              {cargando ? 'Guardando...' : 'Confirmar Reprogramación'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}

export default ReprogramarTurnoModal

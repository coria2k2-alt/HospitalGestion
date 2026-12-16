import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export function CancelarTurnoModal({
  turno,
  isOpen = true,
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
    onConfirm(motivo.trim())
  }

  return (
    <Modal titulo="Cancelar turno" onClose={onClose} cerrable={!cargando}>
      <form className="clinica-form" onSubmit={handleSubmit}>
        {error && <Alert variant="error">{error}</Alert>}

        <p>
          ¿Estás seguro de que deseas cancelar el turno con el médico{' '}
          <strong>{turno.medicoNombreCompleto}</strong> previsto para el{' '}
          <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>?
        </p>

        <div className="clinica-field">
          <label htmlFor="motivoCancelacion">
            Motivo de cancelación (opcional)
          </label>
          <textarea
            id="motivoCancelacion"
            rows="3"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ingresá el motivo de la cancelación..."
            disabled={cargando}
          />
        </div>

        <div className="clinica-form-actions">
          <button
            type="button"
            className="perfil-button"
            onClick={onClose}
            disabled={cargando}
          >
            Volver
          </button>
          <button
            type="submit"
            className="perfil-button clinica-button--danger"
            disabled={cargando}
          >
            {cargando ? 'Cancelando...' : 'Confirmar cancelación'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default CancelarTurnoModal

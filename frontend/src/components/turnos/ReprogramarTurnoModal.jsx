import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export function ReprogramarTurnoModal({
  turno,
  isOpen = true,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
}) {
  const [nuevaFechaHora, setNuevaFechaHora] = useState('')
  const [validacion, setValidacion] = useState('')

  if (!isOpen || !turno) {
    return null
  }

  const handleSubmit = (e) => {
    e.preventDefault()

    if (!nuevaFechaHora) {
      setValidacion('Elegí una fecha y hora para reprogramar el turno.')
      return
    }

    const dateObj = new Date(nuevaFechaHora)

    if (Number.isNaN(dateObj.getTime())) {
      setValidacion('Ingresá una fecha y hora válida.')
      return
    }

    if (dateObj.getTime() <= Date.now()) {
      setValidacion('La nueva fecha y hora debe ser futura.')
      return
    }

    setValidacion('')
    onConfirm(dateObj.toISOString())
  }

  const now = new Date()
  const localIsoNow = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16)

  return (
    <Modal titulo="Reprogramar turno" onClose={onClose} cerrable={!cargando}>
      <form className="clinica-form" onSubmit={handleSubmit}>
        {(error || validacion) && (
          <Alert variant="error">{error || validacion}</Alert>
        )}

        <p>
          Turno actual con el médico{' '}
          <strong>{turno.medicoNombreCompleto}</strong>:
          <br />
          <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
        </p>

        <div className="clinica-field">
          <label htmlFor="nuevaFechaHora">Nueva fecha y hora</label>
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

        <div className="clinica-form-actions">
          <button
            type="button"
            className="perfil-button"
            onClick={onClose}
            disabled={cargando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="perfil-button perfil-button--primary"
            disabled={cargando || !nuevaFechaHora}
          >
            {cargando ? 'Guardando...' : 'Confirmar reprogramación'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export default ReprogramarTurnoModal

import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import {
  MOTIVO_CANCELACION_MAX,
  formatFechaHoraLocal,
} from '../../services/turnosService.js'

function CancelarTurnoModalContent({
  turno,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
  errorVariant = 'error',
  mostrarPaciente = false,
}) {
  const [motivo, setMotivo] = useState('')
  const [errorLocal, setErrorLocal] = useState('')

  const handleMotivoChange = (event) => {
    setMotivo(event.target.value)

    if (errorLocal) {
      setErrorLocal('')
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()

    if (cargando) {
      return
    }

    const motivoLimpio = motivo.trim()

    if (motivoLimpio.length > MOTIVO_CANCELACION_MAX) {
      setErrorLocal(
        `El motivo de cancelación no puede superar los ${MOTIVO_CANCELACION_MAX} caracteres.`,
      )
      return
    }

    setErrorLocal('')
    onConfirm(motivoLimpio)
  }

  return (
    <Modal titulo="Cancelar turno" onClose={onClose} cerrable={!cargando}>
      <form
        className="clinica-form"
        onSubmit={handleSubmit}
        aria-busy={cargando}
      >
        {errorLocal && <Alert variant="error">{errorLocal}</Alert>}
        {error && <Alert variant={errorVariant}>{error}</Alert>}

        <p>
          ¿Estás seguro de que deseas cancelar el turno
          {mostrarPaciente && turno.pacienteNombreCompleto ? (
            <>
              {' '}
              del paciente <strong>{turno.pacienteNombreCompleto}</strong>
            </>
          ) : null}{' '}
          con el médico <strong>{turno.medicoNombreCompleto}</strong> previsto
          para el <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>?
        </p>

        <div className="clinica-field">
          <label htmlFor="motivoCancelacion">
            Motivo de cancelación (opcional)
          </label>
          <textarea
            id="motivoCancelacion"
            rows="3"
            maxLength={MOTIVO_CANCELACION_MAX}
            value={motivo}
            onChange={handleMotivoChange}
            placeholder="Ingresá el motivo de la cancelación..."
            disabled={cargando}
            aria-describedby="motivoCancelacion-ayuda"
          />
          <div className="turnos-field-meta">
            <span id="motivoCancelacion-ayuda" className="turnos-hint">
              Máximo {MOTIVO_CANCELACION_MAX} caracteres.
            </span>
            <span className="turnos-counter" aria-hidden="true">
              {motivo.length}/{MOTIVO_CANCELACION_MAX}
            </span>
          </div>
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

export function CancelarTurnoModal({
  turno,
  isOpen = true,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
  errorVariant = 'error',
  mostrarPaciente = false,
}) {
  if (!isOpen || !turno) {
    return null
  }

  return (
    <CancelarTurnoModalContent
      key={turno.id}
      turno={turno}
      onClose={onClose}
      onConfirm={onConfirm}
      cargando={cargando}
      error={error}
      errorVariant={errorVariant}
      mostrarPaciente={mostrarPaciente}
    />
  )
}

export default CancelarTurnoModal

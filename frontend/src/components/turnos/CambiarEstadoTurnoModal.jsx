import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import {
  ESTADO_TURNO,
  ESTADOS_TURNO_INFO,
  formatFechaHoraLocal,
  normalizarEstadoTurno,
} from '../../services/turnosService.js'

function CambiarEstadoTurnoModalContent({
  turno,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
}) {
  const [nuevoEstado, setNuevoEstado] = useState(
    () => normalizarEstadoTurno(turno.estado) || ESTADO_TURNO.RESERVADO,
  )
  const [observaciones, setObservaciones] = useState(
    () => turno.observaciones || '',
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm({
      estado: nuevoEstado,
      observaciones: observaciones.trim() || null,
    })
  }

  return (
    <Modal
      titulo="Cambiar estado del turno"
      onClose={onClose}
      cerrable={!cargando}
    >
      <form className="clinica-form" onSubmit={handleSubmit}>
        {error && <Alert variant="error">{error}</Alert>}

        <p>
          Paciente: <strong>{turno.pacienteNombreCompleto}</strong>
          <br />
          Médico: <strong>{turno.medicoNombreCompleto}</strong> (
          {turno.especialidadNombre})
          <br />
          Fecha y hora: <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
        </p>

        <div className="clinica-field">
          <label htmlFor="nuevoEstado">Nuevo estado</label>
          <select
            id="nuevoEstado"
            value={nuevoEstado}
            onChange={(e) => setNuevoEstado(e.target.value)}
            required
            disabled={cargando}
          >
            {ESTADOS_TURNO_INFO.map((est) => (
              <option key={est.id} value={est.id}>
                {est.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="clinica-field">
          <label htmlFor="observacionesTurno">
            Observaciones médicas / notas
          </label>
          <textarea
            id="observacionesTurno"
            rows="3"
            value={observaciones}
            onChange={(e) => setObservaciones(e.target.value)}
            placeholder="Ingresá notas u observaciones del turno..."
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
            disabled={cargando}
          >
            {cargando ? 'Guardando...' : 'Actualizar estado'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function CambiarEstadoTurnoModal({
  turno,
  isOpen = true,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
}) {
  if (!isOpen || !turno) {
    return null
  }

  return (
    <CambiarEstadoTurnoModalContent
      key={turno.id}
      turno={turno}
      onClose={onClose}
      onConfirm={onConfirm}
      cargando={cargando}
      error={error}
    />
  )
}

export default CambiarEstadoTurnoModal

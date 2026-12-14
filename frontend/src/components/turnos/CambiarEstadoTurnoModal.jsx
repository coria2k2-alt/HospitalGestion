import { useState, useEffect } from 'react'
import Alert from '../ui/Alert.jsx'
import { ESTADOS_TURNO_INFO, formatFechaHoraLocal } from '../../services/turnosService.js'

export function CambiarEstadoTurnoModal({
  turno,
  isOpen,
  onClose,
  onConfirm,
  cargando = false,
  error = null,
}) {
  const [nuevoEstado, setNuevoEstado] = useState('')
  const [observaciones, setObservaciones] = useState('')

  useEffect(() => {
    if (turno) {
      setNuevoEstado(String(turno.estado))
      setObservaciones(turno.observaciones || '')
    }
  }, [turno])

  if (!isOpen || !turno) {
    return null
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    onConfirm({
      estado: Number(nuevoEstado),
      observaciones: observaciones.trim() || null,
    })
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true">
      <div className="modal-container">
        <header className="modal-header">
          <h3>Cambiar Estado del Turno</h3>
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
              Paciente: <strong>{turno.pacienteNombreCompleto}</strong>
              <br />
              Médico: <strong>{turno.medicoNombreCompleto}</strong> ({turno.especialidadNombre})
              <br />
              Fecha y Hora: <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
            </p>

            <div className="form-group">
              <label htmlFor="nuevoEstado">Nuevo Estado:</label>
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

            <div className="form-group">
              <label htmlFor="observacionesTurno">Observaciones médicas / Notas:</label>
              <textarea
                id="observacionesTurno"
                rows="3"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Ingresá notas u observaciones del turno..."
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
              disabled={cargando}
            >
              {cargando ? 'Guardando...' : 'Actualizar Estado'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  )
}

export default CambiarEstadoTurnoModal

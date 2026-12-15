import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function CrearAtencionModal({
  turno,
  onClose,
  onConfirm,
  cargando = false,
  error = '',
}) {
  const [diagnostico, setDiagnostico] = useState('')
  const [tratamiento, setTratamiento] = useState('')
  const [validacion, setValidacion] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    const diagnosticoLimpio = diagnostico.trim()

    if (!diagnosticoLimpio) {
      setValidacion('El diagnóstico es obligatorio.')
      return
    }

    setValidacion('')
    onConfirm({
      turnoId: turno.id,
      diagnostico: diagnosticoLimpio,
      tratamiento: tratamiento.trim() || null,
    })
  }

  return (
    <Modal
      titulo="Registrar atención"
      onClose={onClose}
      cerrable={!cargando}
      ancho="wide"
    >
      <form className="clinica-form" onSubmit={handleSubmit}>
        {(error || validacion) && (
          <Alert variant="error">{error || validacion}</Alert>
        )}

        <p className="clinica-muted">
          Paciente: <strong>{turno.pacienteNombreCompleto}</strong>
          <br />
          Turno: <strong>{formatFechaHoraLocal(turno.fechaHoraInicio)}</strong>
          {turno.especialidadNombre && (
            <>
              {' '}
              · {turno.especialidadNombre}
            </>
          )}
        </p>

        <div className="clinica-field">
          <label htmlFor="crearAtencionDiagnostico">Diagnóstico *</label>
          <textarea
            id="crearAtencionDiagnostico"
            rows="4"
            maxLength="1000"
            value={diagnostico}
            onChange={(event) => setDiagnostico(event.target.value)}
            placeholder="Diagnóstico del paciente"
            disabled={cargando}
            required
          />
        </div>

        <div className="clinica-field">
          <label htmlFor="crearAtencionTratamiento">Tratamiento</label>
          <textarea
            id="crearAtencionTratamiento"
            rows="3"
            maxLength="2000"
            value={tratamiento}
            onChange={(event) => setTratamiento(event.target.value)}
            placeholder="Tratamiento indicado (opcional)"
            disabled={cargando}
          />
        </div>

        <p className="clinica-muted clinica-small">
          El diagnóstico no se puede editar después de crear la atención. El
          backend solo permite crearla y cerrarla.
        </p>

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
            {cargando ? 'Registrando...' : 'Registrar atención'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

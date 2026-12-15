import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'

export default function CerrarAtencionModal({
  atencion,
  onClose,
  onConfirm,
  cargando = false,
  error = '',
}) {
  const [observacionesCierre, setObservacionesCierre] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    onConfirm({
      observacionesCierre: observacionesCierre.trim() || null,
    })
  }

  return (
    <Modal
      titulo="Cerrar atención"
      onClose={onClose}
      cerrable={!cargando}
    >
      <form className="clinica-form" onSubmit={handleSubmit}>
        {error && <Alert variant="error">{error}</Alert>}

        <p>
          ¿Confirmás el cierre de la atención de{' '}
          <strong>{atencion.pacienteNombreCompleto}</strong>? Una atención
          cerrada no puede reabrirse ni recibir nuevas entradas de historia.
        </p>

        <div className="clinica-field">
          <label htmlFor="cerrarAtencionObservaciones">
            Observaciones de cierre
          </label>
          <textarea
            id="cerrarAtencionObservaciones"
            rows="4"
            maxLength="1000"
            value={observacionesCierre}
            onChange={(event) =>
              setObservacionesCierre(event.target.value)
            }
            placeholder="Observaciones finales (opcional)"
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
            className="perfil-button clinica-button--danger"
            disabled={cargando}
          >
            {cargando ? 'Cerrando...' : 'Confirmar cierre'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

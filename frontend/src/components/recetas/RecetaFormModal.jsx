import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import EditorItemsReceta from './EditorItemsReceta.jsx'
import { crearItemVacio } from './itemsReceta.js'

function limpiarItem(item) {
  return {
    medicamento: item.medicamento.trim(),
    dosis: item.dosis.trim() || null,
    frecuencia: item.frecuencia.trim() || null,
    duracion: item.duracion.trim() || null,
    indicaciones: item.indicaciones.trim() || null,
  }
}

function tieneDatos(item) {
  return [
    item.medicamento,
    item.dosis,
    item.frecuencia,
    item.duracion,
    item.indicaciones,
  ].some((valor) => valor.trim())
}

export default function RecetaFormModal({
  atencion,
  onClose,
  onConfirm,
  cargando = false,
  error = '',
}) {
  const [indicacionesGenerales, setIndicacionesGenerales] = useState('')
  const [items, setItems] = useState(() => [crearItemVacio()])
  const [validacion, setValidacion] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()

    const itemsConDatos = items.filter(tieneDatos)

    if (itemsConDatos.length === 0) {
      setValidacion('Agregá al menos un medicamento.')
      return
    }

    if (itemsConDatos.some((item) => !item.medicamento.trim())) {
      setValidacion('Cada medicamento debe tener un nombre.')
      return
    }

    setValidacion('')
    onConfirm({
      atencionMedicaId: atencion.id,
      indicacionesGenerales: indicacionesGenerales.trim() || null,
      items: itemsConDatos.map(limpiarItem),
    })
  }

  return (
    <Modal
      titulo="Emitir receta"
      onClose={onClose}
      cerrable={!cargando}
      ancho="wide"
    >
      <form className="clinica-form" onSubmit={handleSubmit}>
        {(error || validacion) && (
          <Alert variant="error">{error || validacion}</Alert>
        )}

        <p className="clinica-muted">
          Paciente: <strong>{atencion.pacienteNombreCompleto}</strong>
          <br />
          Atención: <strong>#{atencion.id}</strong>
        </p>

        <div className="clinica-field">
          <label htmlFor="indicacionesGenerales">
            Indicaciones generales
          </label>
          <textarea
            id="indicacionesGenerales"
            rows="3"
            maxLength="2000"
            value={indicacionesGenerales}
            onChange={(event) =>
              setIndicacionesGenerales(event.target.value)
            }
            placeholder="Indicaciones generales de la receta (opcional)"
            disabled={cargando}
          />
        </div>

        <EditorItemsReceta
          items={items}
          onChange={setItems}
          disabled={cargando}
        />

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
            {cargando ? 'Emitiendo...' : 'Emitir receta'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

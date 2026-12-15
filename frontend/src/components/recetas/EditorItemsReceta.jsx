import { crearItemVacio } from './itemsReceta.js'

export default function EditorItemsReceta({
  items,
  onChange,
  disabled = false,
}) {
  const actualizarCampo = (indice, campo, valor) => {
    onChange(
      items.map((item, posicion) =>
        posicion === indice ? { ...item, [campo]: valor } : item,
      ),
    )
  }

  const agregarItem = () => {
    onChange([...items, crearItemVacio()])
  }

  const eliminarItem = (indice) => {
    if (items.length === 1) {
      return
    }

    onChange(items.filter((_, posicion) => posicion !== indice))
  }

  return (
    <div className="clinica-stack">
      {items.map((item, indice) => (
        <fieldset className="clinica-fieldset" key={item._key}>
          <legend>Medicamento {indice + 1}</legend>

          <div className="clinica-field">
            <label htmlFor={`medicamento-${item._key}`}>
              Medicamento *
            </label>
            <input
              id={`medicamento-${item._key}`}
              type="text"
              maxLength="200"
              value={item.medicamento}
              onChange={(event) =>
                actualizarCampo(indice, 'medicamento', event.target.value)
              }
              placeholder="Nombre del medicamento"
              disabled={disabled}
              required
            />
          </div>

          <div className="clinica-form-grid">
            <div className="clinica-field">
              <label htmlFor={`dosis-${item._key}`}>Dosis</label>
              <input
                id={`dosis-${item._key}`}
                type="text"
                maxLength="100"
                value={item.dosis}
                onChange={(event) =>
                  actualizarCampo(indice, 'dosis', event.target.value)
                }
                placeholder="Ej. 500 mg"
                disabled={disabled}
              />
            </div>

            <div className="clinica-field">
              <label htmlFor={`frecuencia-${item._key}`}>Frecuencia</label>
              <input
                id={`frecuencia-${item._key}`}
                type="text"
                maxLength="100"
                value={item.frecuencia}
                onChange={(event) =>
                  actualizarCampo(indice, 'frecuencia', event.target.value)
                }
                placeholder="Ej. cada 8 horas"
                disabled={disabled}
              />
            </div>

            <div className="clinica-field">
              <label htmlFor={`duracion-${item._key}`}>Duración</label>
              <input
                id={`duracion-${item._key}`}
                type="text"
                maxLength="100"
                value={item.duracion}
                onChange={(event) =>
                  actualizarCampo(indice, 'duracion', event.target.value)
                }
                placeholder="Ej. 7 días"
                disabled={disabled}
              />
            </div>
          </div>

          <div className="clinica-field">
            <label htmlFor={`indicaciones-${item._key}`}>Indicaciones</label>
            <textarea
              id={`indicaciones-${item._key}`}
              rows="2"
              maxLength="500"
              value={item.indicaciones}
              onChange={(event) =>
                actualizarCampo(indice, 'indicaciones', event.target.value)
              }
              placeholder="Indicaciones adicionales (opcional)"
              disabled={disabled}
            />
          </div>

          <button
            type="button"
            className="perfil-link-button clinica-remove-item"
            onClick={() => eliminarItem(indice)}
            disabled={disabled || items.length === 1}
          >
            Quitar medicamento
          </button>
        </fieldset>
      ))}

      <div>
        <button
          type="button"
          className="perfil-button perfil-button--ghost"
          onClick={agregarItem}
          disabled={disabled}
        >
          + Agregar medicamento
        </button>
      </div>
    </div>
  )
}

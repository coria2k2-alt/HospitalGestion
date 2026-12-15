import { useState } from 'react'
import Alert from '../ui/Alert.jsx'

export default function AgregarEntradaHistoria({
  onGuardar,
  enviando = false,
  error = '',
}) {
  const [contenido, setContenido] = useState('')
  const [validacion, setValidacion] = useState('')

  const handleSubmit = async (event) => {
    event.preventDefault()

    const texto = contenido.trim()

    if (!texto) {
      setValidacion('El contenido de la entrada es obligatorio.')
      return
    }

    setValidacion('')
    const guardado = await onGuardar(texto)

    if (guardado) {
      setContenido('')
    }
  }

  return (
    <form className="clinica-form" onSubmit={handleSubmit}>
      {(error || validacion) && (
        <Alert variant="error">{error || validacion}</Alert>
      )}

      <div className="clinica-field">
        <label htmlFor="nuevaEntradaHistoria">Nueva entrada de historia</label>
        <textarea
          id="nuevaEntradaHistoria"
          rows="4"
          maxLength="4000"
          value={contenido}
          onChange={(event) => setContenido(event.target.value)}
          placeholder="Evolución, indicaciones o notas clínicas"
          disabled={enviando}
          required
        />
      </div>

      <div className="clinica-form-actions">
        <button
          type="submit"
          className="perfil-button perfil-button--primary"
          disabled={enviando}
        >
          {enviando ? 'Guardando...' : 'Agregar entrada'}
        </button>
      </div>
    </form>
  )
}

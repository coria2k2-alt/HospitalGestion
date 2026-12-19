import { useState } from 'react'
import Modal from '../ui/Modal.jsx'
import { getFieldErrors } from '../../services/apiErrors.js'

function validar(form) {
  const errors = {}
  const duracion = Number(form.duracionTurnoMinutos)

  if (!form.nombre.trim()) {
    errors.nombre = 'El nombre de la especialidad es obligatorio.'
  }

  if (
    !Number.isInteger(duracion) ||
    duracion < 5 ||
    duracion > 240
  ) {
    errors.duracionTurnoMinutos =
      'La duración debe ser un número entero entre 5 y 240 minutos.'
  }

  return errors
}

export default function EspecialidadModal({
  especialidad = null,
  onGuardar,
  onClose,
}) {
  const esEdicion = Boolean(especialidad)
  const [form, setForm] = useState(() => ({
    nombre: especialidad?.nombre ?? '',
    descripcion: especialidad?.descripcion ?? '',
    duracionTurnoMinutos: String(especialidad?.duracionTurnoMinutos ?? 30),
    activa: especialidad?.activa ?? true,
  }))
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [enviando, setEnviando] = useState(false)

  function handleChange(event) {
    const { name, value, type, checked } = event.target

    setForm((actual) => ({
      ...actual,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setErrors((actual) => ({ ...actual, [name]: '' }))
    setGeneralError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setGeneralError('')

    const validationErrors = validar(form)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setEnviando(true)

    try {
      await onGuardar({
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        duracionTurnoMinutos: Number(form.duracionTurnoMinutos),
        activa: form.activa,
      })
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      setErrors((actual) => ({ ...actual, ...fieldErrors }))
      setGeneralError(
        Object.keys(fieldErrors).length > 0
          ? ''
          : error?.message || 'No se pudo guardar la especialidad.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      titulo={esEdicion ? 'Editar especialidad' : 'Nueva especialidad'}
      onClose={onClose}
      cerrable={!enviando}
    >
      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        <div className="form-field">
          <label htmlFor="especialidad-nombre">Nombre</label>
          <input
            id="especialidad-nombre"
            name="nombre"
            type="text"
            value={form.nombre}
            onChange={handleChange}
            disabled={enviando}
            aria-invalid={Boolean(errors.nombre)}
            aria-describedby={
              errors.nombre ? 'especialidad-nombre-error' : undefined
            }
          />
          {errors.nombre && (
            <p className="form-error" id="especialidad-nombre-error">
              {errors.nombre}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="especialidad-descripcion">Descripción</label>
          <textarea
            id="especialidad-descripcion"
            name="descripcion"
            rows="3"
            value={form.descripcion}
            onChange={handleChange}
            disabled={enviando}
          />
        </div>

        <div className="form-field">
          <label htmlFor="especialidad-duracion">
            Duración del turno (minutos)
          </label>
          <input
            id="especialidad-duracion"
            name="duracionTurnoMinutos"
            type="number"
            min="5"
            max="240"
            step="1"
            value={form.duracionTurnoMinutos}
            onChange={handleChange}
            disabled={enviando}
            aria-invalid={Boolean(errors.duracionTurnoMinutos)}
            aria-describedby={
              errors.duracionTurnoMinutos
                ? 'especialidad-duracion-error'
                : 'especialidad-duracion-ayuda'
            }
          />
          <p className="form-hint" id="especialidad-duracion-ayuda">
            Entre 5 y 240 minutos. Define el tamaño de los turnos de la
            especialidad.
          </p>
          {errors.duracionTurnoMinutos && (
            <p className="form-error" id="especialidad-duracion-error">
              {errors.duracionTurnoMinutos}
            </p>
          )}
        </div>

        <div className="form-field">
          <label className="admin-checkbox">
            <input
              type="checkbox"
              name="activa"
              checked={form.activa}
              onChange={handleChange}
              disabled={enviando}
            />
            <span>Especialidad activa para reserva de turnos</span>
          </label>
        </div>

        {generalError && (
          <p className="form-alert" role="alert">
            {generalError}
          </p>
        )}

        <div className="admin-form-actions">
          <button
            type="button"
            className="admin-button admin-button--ghost"
            onClick={onClose}
            disabled={enviando}
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="admin-button admin-button--primary"
            disabled={enviando}
          >
            {enviando
              ? 'Guardando...'
              : esEdicion
                ? 'Guardar cambios'
                : 'Crear especialidad'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

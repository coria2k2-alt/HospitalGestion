import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import Modal from '../ui/Modal.jsx'
import { getFieldErrors } from '../../services/apiErrors.js'
import { DIAS_SEMANA } from '../../services/disponibilidadesService.js'

function toMinutes(hora) {
  const [horas, minutos] = String(hora ?? '')
    .split(':')
    .map(Number)

  if (!Number.isFinite(horas) || !Number.isFinite(minutos)) {
    return null
  }

  return horas * 60 + minutos
}

function validar(form, especialidadSeleccionada) {
  const errors = {}

  if (!form.especialidadId) {
    errors.especialidadId = 'Elegí una especialidad.'
  }

  if (!/^[1-7]$/.test(String(form.dia))) {
    errors.dia = 'Elegí un día de la semana.'
  }

  if (!form.horaInicio) {
    errors.horaInicio = 'Ingresá la hora de inicio.'
  }

  if (!form.horaFin) {
    errors.horaFin = 'Ingresá la hora de fin.'
  }

  const inicio = toMinutes(form.horaInicio)
  const fin = toMinutes(form.horaFin)

  if (inicio !== null && fin !== null) {
    if (inicio >= fin) {
      errors.horaFin = 'La hora de fin debe ser posterior a la de inicio.'
    } else if (
      especialidadSeleccionada?.duracionTurnoMinutos &&
      fin - inicio < especialidadSeleccionada.duracionTurnoMinutos
    ) {
      errors.horaFin = `La franja debe permitir al menos un turno de ${especialidadSeleccionada.duracionTurnoMinutos} minutos.`
    }
  }

  return errors
}

export default function DisponibilidadModal({
  disponibilidad = null,
  especialidades = [],
  especialidadPorDefectoId = null,
  avisoTurnosReservados = false,
  onGuardar,
  onClose,
}) {
  const esEdicion = Boolean(disponibilidad)
  const [form, setForm] = useState(() => {
    const especialidadExiste = especialidades.some(
      (especialidad) => especialidad.id === disponibilidad?.especialidadId,
    )
    const especialidadPorDefectoExiste =
      !esEdicion &&
      especialidadPorDefectoId !== null &&
      especialidadPorDefectoId !== undefined &&
      especialidades.some(
        (especialidad) =>
          Number(especialidad.id) === Number(especialidadPorDefectoId),
      )

    return {
      especialidadId:
        esEdicion && especialidadExiste
          ? String(disponibilidad.especialidadId)
          : especialidadPorDefectoExiste
            ? String(especialidadPorDefectoId)
            : '',
      dia: disponibilidad?.dia ? String(disponibilidad.dia) : '1',
      horaInicio: disponibilidad?.horaInicio ?? '',
      horaFin: disponibilidad?.horaFin ?? '',
      activa: disponibilidad?.activa ?? true,
    }
  })
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const especialidadSeleccionada = especialidades.find(
    (especialidad) => String(especialidad.id) === String(form.especialidadId),
  )

  const especialidadActualInactiva =
    esEdicion &&
    disponibilidad?.especialidadId &&
    !especialidades.some(
      (especialidad) => especialidad.id === disponibilidad.especialidadId,
    )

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

    const validationErrors = validar(form, especialidadSeleccionada)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setEnviando(true)

    try {
      await onGuardar({
        especialidadId: Number(form.especialidadId),
        dia: Number(form.dia),
        horaInicio: form.horaInicio,
        horaFin: form.horaFin,
        activa: form.activa,
      })
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      setErrors((actual) => ({ ...actual, ...fieldErrors }))
      setGeneralError(
        Object.keys(fieldErrors).length > 0
          ? ''
          : error?.message || 'No se pudo guardar la franja horaria.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal
      titulo={esEdicion ? 'Editar franja horaria' : 'Nueva franja horaria'}
      onClose={onClose}
      cerrable={!enviando}
    >
      <form className="admin-form" onSubmit={handleSubmit} noValidate>
        {especialidades.length === 0 && (
          <Alert
            variant="warning"
            title="Sin especialidades activas"
          >
            Activá al menos una especialidad para poder cargar disponibilidad.
          </Alert>
        )}

        {especialidadActualInactiva && (
          <Alert variant="warning" title="Especialidad inactiva">
            La especialidad actual ({disponibilidad.especialidadNombre || 'sin nombre'}) no está activa.
            Elegí una especialidad activa para guardar los cambios.
          </Alert>
        )}

        {avisoTurnosReservados && (
          <Alert variant="info">
            Los cambios en esta franja no cancelan los turnos ya reservados.
          </Alert>
        )}

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="disponibilidad-especialidad">Especialidad</label>
            <select
              id="disponibilidad-especialidad"
              name="especialidadId"
              value={form.especialidadId}
              onChange={handleChange}
              disabled={enviando || especialidades.length === 0}
              aria-invalid={Boolean(errors.especialidadId)}
              aria-describedby={
                errors.especialidadId
                  ? 'disponibilidad-especialidad-error'
                  : undefined
              }
            >
              <option value="">Seleccioná una especialidad</option>
              {especialidades.map((especialidad) => (
                <option key={especialidad.id} value={especialidad.id}>
                  {especialidad.nombre}
                  {especialidad.duracionTurnoMinutos
                    ? ` (${especialidad.duracionTurnoMinutos} min)`
                    : ''}
                </option>
              ))}
            </select>
            {errors.especialidadId && (
              <p
                className="form-error"
                id="disponibilidad-especialidad-error"
              >
                {errors.especialidadId}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="disponibilidad-dia">Día</label>
            <select
              id="disponibilidad-dia"
              name="dia"
              value={form.dia}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.dia)}
              aria-describedby={
                errors.dia ? 'disponibilidad-dia-error' : undefined
              }
            >
              {DIAS_SEMANA.map((dia) => (
                <option key={dia.id} value={dia.id}>
                  {dia.nombre}
                </option>
              ))}
            </select>
            {errors.dia && (
              <p className="form-error" id="disponibilidad-dia-error">
                {errors.dia}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="disponibilidad-hora-inicio">Hora de inicio</label>
            <input
              id="disponibilidad-hora-inicio"
              name="horaInicio"
              type="time"
              value={form.horaInicio}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.horaInicio)}
              aria-describedby={
                errors.horaInicio
                  ? 'disponibilidad-hora-inicio-error'
                  : undefined
              }
            />
            {errors.horaInicio && (
              <p
                className="form-error"
                id="disponibilidad-hora-inicio-error"
              >
                {errors.horaInicio}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="disponibilidad-hora-fin">Hora de fin</label>
            <input
              id="disponibilidad-hora-fin"
              name="horaFin"
              type="time"
              value={form.horaFin}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.horaFin)}
              aria-describedby={
                errors.horaFin
                  ? 'disponibilidad-hora-fin-error'
                  : undefined
              }
            />
            {errors.horaFin && (
              <p className="form-error" id="disponibilidad-hora-fin-error">
                {errors.horaFin}
              </p>
            )}
          </div>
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
            <span>Franja activa para reserva de turnos</span>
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
            disabled={enviando || especialidades.length === 0}
          >
            {enviando
              ? 'Guardando...'
              : esEdicion
                ? 'Guardar cambios'
                : 'Agregar franja'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

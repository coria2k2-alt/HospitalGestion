import { useRef, useState } from 'react'
import { Link } from 'react-router'
import Alert from '../ui/Alert.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import LoadingState from '../ui/LoadingState.jsx'
import { useEspecialidadesCatalogo } from '../../hooks/useEspecialidadesCatalogo.js'
import { useMedicosPorEspecialidad } from '../../hooks/useMedicosPorEspecialidad.js'
import { useTurnosDisponibles } from '../../hooks/useTurnosDisponibles.js'
import { getFieldErrors } from '../../services/apiErrors.js'
import { getNombreCompleto } from '../../services/perfilService.js'
import {
  MOTIVO_CONSULTA_MAX,
  crearTurno,
  formatHoraLocal,
  getFechaLocalHoy,
} from '../../services/turnosService.js'

function esFechaValida(fecha) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(fecha ?? ''))
}

function obtenerMensajeError(error) {
  switch (error?.status) {
    case 400:
      return error.message || 'Revisá los datos ingresados e intentá nuevamente.'
    case 403:
      return 'No tenés permiso para reservar turnos con esta cuenta.'
    case 404:
      return (
        error.message ||
        'No se encontró el médico o la especialidad seleccionada.'
      )
    case 409:
      return `${error.message || 'El horario seleccionado ya no está disponible.'} Actualizamos los horarios para que elijas otro.`
    case 0:
      return (
        error.message ||
        'No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.'
      )
    case 500:
      return 'Ocurrió un error inesperado al confirmar el turno. Intentá nuevamente en unos instantes.'
    default:
      return error?.message || 'No se pudo confirmar el turno.'
  }
}

export function CrearTurnoFormulario({ perfil, onTurnoCreado }) {
  const {
    especialidades,
    cargando: cargandoEspecialidades,
    error: errorEspecialidades,
    recargar: recargarEspecialidades,
  } = useEspecialidadesCatalogo()

  const [especialidadId, setEspecialidadId] = useState('')
  const [medicoId, setMedicoId] = useState('')
  const [fecha, setFecha] = useState('')
  const [slotSeleccionado, setSlotSeleccionado] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [mensajeError, setMensajeError] = useState('')
  const [esConflicto, setEsConflicto] = useState(false)
  const especialidadRef = useRef(null)
  const medicoRef = useRef(null)
  const fechaRef = useRef(null)
  const slotsRef = useRef(null)

  const {
    medicos,
    cargando: cargandoMedicos,
    error: errorMedicos,
    recargar: recargarMedicos,
  } = useMedicosPorEspecialidad(especialidadId)

  const {
    disponibles,
    cargando: cargandoDisponibles,
    error: errorDisponibles,
    recargar: recargarDisponibles,
  } = useTurnosDisponibles({
    medicoId,
    especialidadId,
    fecha,
  })

  const hoy = getFechaLocalHoy()
  const nombrePaciente = getNombreCompleto(perfil)
  const puedeConfirmar =
    Boolean(especialidadId && medicoId && fecha && slotSeleccionado) &&
    !cargandoDisponibles &&
    !enviando

  const limpiarFeedback = (campo) => {
    setMensajeError('')
    setEsConflicto(false)

    if (!campo) {
      return
    }

    setFieldErrors((actual) => {
      if (!actual[campo]) {
        return actual
      }

      const siguiente = { ...actual }
      delete siguiente[campo]
      return siguiente
    })
  }

  const handleEspecialidadChange = (event) => {
    setEspecialidadId(event.target.value)
    setMedicoId('')
    setSlotSeleccionado(null)
    setFieldErrors({})
    limpiarFeedback()
  }

  const handleMedicoChange = (event) => {
    setMedicoId(event.target.value)
    setSlotSeleccionado(null)
    limpiarFeedback('medicoId')
  }

  const handleFechaChange = (event) => {
    setFecha(event.target.value)
    setSlotSeleccionado(null)
    limpiarFeedback('fechaHoraInicio')
  }

  const handleSlotChange = (slot) => {
    setSlotSeleccionado(slot)
    limpiarFeedback('fechaHoraInicio')
  }

  const handleMotivoChange = (event) => {
    setMotivo(event.target.value)
    limpiarFeedback('motivoConsulta')
  }

  const enfocarEspecialidad = () => {
    setEspecialidadId('')
    setMedicoId('')
    setSlotSeleccionado(null)
    setFieldErrors({})
    limpiarFeedback()
    especialidadRef.current?.focus()
  }

  const enfocarFecha = () => {
    fechaRef.current?.focus()
  }

  const validarAntesDeEnviar = () => {
    const errores = {}

    if (!especialidadId) {
      errores.especialidadId = 'Elegí una especialidad.'
    }

    if (!medicoId) {
      errores.medicoId = 'Elegí un médico.'
    }

    if (!fecha) {
      errores.fechaHoraInicio = 'Elegí una fecha para consultar horarios.'
    } else if (!esFechaValida(fecha)) {
      errores.fechaHoraInicio = 'Ingresá una fecha válida.'
    } else if (fecha < hoy) {
      errores.fechaHoraInicio = 'La fecha no puede ser anterior a hoy.'
    }

    if (!slotSeleccionado) {
      errores.fechaHoraInicio =
        'Elegí uno de los horarios disponibles para confirmar el turno.'
    }

    if (motivo.trim().length > MOTIVO_CONSULTA_MAX) {
      errores.motivoConsulta = `El motivo de consulta no puede superar los ${MOTIVO_CONSULTA_MAX} caracteres.`
    }

    return errores
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    limpiarFeedback()

    const errores = validarAntesDeEnviar()
    if (Object.keys(errores).length > 0) {
      setFieldErrors(errores)
      return
    }

    const payload = {
      medicoId: Number(medicoId),
      especialidadId: Number(especialidadId),
      fechaHoraInicio: slotSeleccionado.fechaHoraInicio,
    }

    const motivoLimpio = motivo.trim()
    if (motivoLimpio) {
      payload.motivoConsulta = motivoLimpio
    }

    setEnviando(true)

    try {
      const turno = await crearTurno(payload)
      setEnviando(false)
      onTurnoCreado?.(turno)
    } catch (error) {
      setEnviando(false)

      if (error?.status === 401) {
        return
      }

      setFieldErrors(getFieldErrors(error))
      setMensajeError(obtenerMensajeError(error))
      setEsConflicto(error?.status === 409)

      if (error?.status === 409) {
        setSlotSeleccionado(null)
        recargarDisponibles()
        requestAnimationFrame(() => slotsRef.current?.focus())
      }
    }
  }

  if (cargandoEspecialidades) {
    return (
      <LoadingState mensaje="Cargando especialidades disponibles..." />
    )
  }

  if (errorEspecialidades) {
    return (
      <Alert variant="error" title="No se pudieron cargar las especialidades">
        {errorEspecialidades}{' '}
        <button
          type="button"
          className="perfil-link-button"
          onClick={recargarEspecialidades}
        >
          Reintentar
        </button>
      </Alert>
    )
  }

  if (especialidades.length === 0) {
    return (
      <EmptyState
        titulo="Sin especialidades disponibles"
        descripcion="No hay especialidades activas habilitadas para reservar turnos en este momento."
        accion={
          <button
            type="button"
            className="perfil-button perfil-button--primary"
            onClick={recargarEspecialidades}
          >
            Reintentar
          </button>
        }
        accionSecundaria={
          <Link className="perfil-button" to="/paciente/turnos">
            Volver a mis turnos
          </Link>
        }
      />
    )
  }

  return (
    <form
      className="turnos-form perfil-card"
      onSubmit={handleSubmit}
      aria-busy={enviando}
      noValidate
    >
      {nombrePaciente && (
        <p className="turnos-patient-note">
          Reservando un turno para <strong>{nombrePaciente}</strong>.
        </p>
      )}

      {mensajeError && (
        <Alert
          variant={esConflicto ? 'warning' : 'error'}
          title={
            esConflicto
              ? 'El horario ya no está disponible'
              : 'No se pudo confirmar el turno'
          }
        >
          {mensajeError}
        </Alert>
      )}

      <div className="turnos-form-grid">
        <div className="clinica-field">
          <label htmlFor="turno-especialidad">Especialidad</label>
          <select
            id="turno-especialidad"
            ref={especialidadRef}
            value={especialidadId}
            onChange={handleEspecialidadChange}
            disabled={enviando}
            aria-invalid={Boolean(fieldErrors.especialidadId)}
            aria-describedby={
              fieldErrors.especialidadId
                ? 'turno-especialidad-error'
                : undefined
            }
            required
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
          {fieldErrors.especialidadId && (
            <p
              id="turno-especialidad-error"
              className="turnos-field-error"
              role="alert"
            >
              {fieldErrors.especialidadId}
            </p>
          )}
        </div>

        <div className="clinica-field">
          <label htmlFor="turno-medico">Médico</label>
          <select
            id="turno-medico"
            ref={medicoRef}
            value={medicoId}
            onChange={handleMedicoChange}
            disabled={
              !especialidadId ||
              enviando ||
              cargandoMedicos ||
              medicos.length === 0
            }
            aria-invalid={Boolean(fieldErrors.medicoId)}
            aria-describedby={
              fieldErrors.medicoId ? 'turno-medico-error' : undefined
            }
            required
          >
            <option value="">
              {!especialidadId
                ? 'Primero elegí una especialidad'
                : cargandoMedicos
                  ? 'Cargando médicos...'
                  : medicos.length === 0
                    ? 'Sin médicos disponibles'
                    : 'Seleccioná un médico'}
            </option>
            {medicos.map((medico) => (
              <option key={medico.id} value={medico.id}>
                {medico.nombreCompleto || `Médico ${medico.id}`}
                {medico.matricula ? ` — Mat. ${medico.matricula}` : ''}
              </option>
            ))}
          </select>
          {fieldErrors.medicoId && (
            <p
              id="turno-medico-error"
              className="turnos-field-error"
              role="alert"
            >
              {fieldErrors.medicoId}
            </p>
          )}
        </div>
      </div>

      {errorMedicos && (
        <Alert variant="error" title="No se pudieron cargar los médicos">
          {errorMedicos}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargarMedicos}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {especialidadId &&
        !cargandoMedicos &&
        !errorMedicos &&
        medicos.length === 0 && (
          <EmptyState
            className="turnos-empty--inline"
            titulo="Sin médicos disponibles"
            descripcion="No hay médicos activos con disponibilidad activa para esta especialidad. Probá con otra especialidad."
            accion={
              <button
                type="button"
                className="perfil-button"
                onClick={enfocarEspecialidad}
              >
                Cambiar especialidad
              </button>
            }
            accionSecundaria={
              <button
                type="button"
                className="perfil-button perfil-button--ghost"
                onClick={recargarMedicos}
              >
                Reintentar
              </button>
            }
          />
        )}

      <div className="clinica-field">
        <label htmlFor="turno-fecha">Fecha</label>
        <input
          id="turno-fecha"
          ref={fechaRef}
          type="date"
          min={hoy}
          value={fecha}
          onChange={handleFechaChange}
          disabled={!medicoId || enviando}
          aria-invalid={Boolean(fieldErrors.fechaHoraInicio)}
          aria-describedby={
            fieldErrors.fechaHoraInicio
              ? 'turno-fecha-error'
              : 'turno-fecha-ayuda'
          }
          required
        />
        <span id="turno-fecha-ayuda" className="turnos-hint">
          Elegí una fecha a partir de hoy para consultar los horarios libres.
        </span>
        {fieldErrors.fechaHoraInicio && (
          <p
            id="turno-fecha-error"
            className="turnos-field-error"
            role="alert"
          >
            {fieldErrors.fechaHoraInicio}
          </p>
        )}
      </div>

      <fieldset
        ref={slotsRef}
        className="turnos-slots-fieldset"
        aria-busy={cargandoDisponibles}
        tabIndex={-1}
      >
        <legend>Horarios disponibles</legend>

        {!especialidadId || !medicoId || !fecha ? (
          <p className="turnos-hint">
            Elegí especialidad, médico y fecha para ver los horarios libres.
          </p>
        ) : cargandoDisponibles ? (
          <LoadingState mensaje="Buscando horarios disponibles..." />
        ) : errorDisponibles ? (
          <Alert variant="error" title="No se pudieron cargar los horarios">
            {errorDisponibles}{' '}
            <button
              type="button"
              className="perfil-link-button"
              onClick={recargarDisponibles}
            >
              Reintentar
            </button>
          </Alert>
        ) : disponibles.length === 0 ? (
          <EmptyState
            className="turnos-empty--inline"
            titulo="No hay horarios disponibles para esta fecha"
            descripcion="Probá con otra fecha, especialidad o médico, o actualizá los horarios."
            accion={
              <button
                type="button"
                className="perfil-button"
                onClick={recargarDisponibles}
              >
                Actualizar horarios
              </button>
            }
            accionSecundaria={
              <button
                type="button"
                className="perfil-button perfil-button--ghost"
                onClick={enfocarFecha}
              >
                Probar otra fecha
              </button>
            }
          />
        ) : (
          <div className="turnos-slots-grid">
            {disponibles.map((slot) => {
              const clave = `${slot.fechaHoraInicio}-${slot.fechaHoraFin}`
              const seleccionado =
                slotSeleccionado?.fechaHoraInicio === slot.fechaHoraInicio

              return (
                <label
                  key={clave}
                  className={`turnos-slot${seleccionado ? ' is-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name="horarioTurno"
                    value={slot.fechaHoraInicio}
                    checked={seleccionado}
                    onChange={() => handleSlotChange(slot)}
                    disabled={enviando}
                  />
                  <span className="turnos-slot-time">
                    {formatHoraLocal(slot.fechaHoraInicio)}
                    {slot.fechaHoraFin
                      ? ` - ${formatHoraLocal(slot.fechaHoraFin)}`
                      : ''}
                  </span>
                </label>
              )
            })}
          </div>
        )}
      </fieldset>

      <div className="clinica-field">
        <label htmlFor="turno-motivo">Motivo de consulta (opcional)</label>
        <textarea
          id="turno-motivo"
          rows="3"
          maxLength={MOTIVO_CONSULTA_MAX}
          value={motivo}
          onChange={handleMotivoChange}
          disabled={enviando}
          placeholder="Ej.: dolor de cabeza persistente desde hace tres días..."
          aria-invalid={Boolean(fieldErrors.motivoConsulta)}
          aria-describedby={
            fieldErrors.motivoConsulta
              ? 'turno-motivo-error'
              : 'turno-motivo-ayuda'
          }
        />
        <div className="turnos-field-meta">
          <span id="turno-motivo-ayuda" className="turnos-hint">
            Máximo {MOTIVO_CONSULTA_MAX} caracteres.
          </span>
          <span className="turnos-counter" aria-hidden="true">
            {motivo.length}/{MOTIVO_CONSULTA_MAX}
          </span>
        </div>
        {fieldErrors.motivoConsulta && (
          <p
            id="turno-motivo-error"
            className="turnos-field-error"
            role="alert"
          >
            {fieldErrors.motivoConsulta}
          </p>
        )}
      </div>

      <div className="clinica-form-actions">
        <Link className="perfil-button" to="/paciente/turnos">
          Volver a mis turnos
        </Link>
        <button
          type="submit"
          className="perfil-button perfil-button--primary"
          disabled={!puedeConfirmar}
        >
          {enviando ? 'Confirmando turno...' : 'Confirmar turno'}
        </button>
      </div>
    </form>
  )
}

export default CrearTurnoFormulario

import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import { ROLES } from '../../context/AuthContext.js'
import { getFieldErrors } from '../../services/apiErrors.js'
import {
  formatFecha,
  toDateInputValue,
} from '../../services/perfilService.js'
import { getRoleLabel } from '../../services/usuariosService.js'

const ROLE_SECTION_TITLES = {
  [ROLES.ADMINISTRADOR]: 'Datos de administrador',
  [ROLES.MEDICO]: 'Datos profesionales',
  [ROLES.PACIENTE]: 'Datos personales',
}

function getToday() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function buildInitialForm(perfil) {
  return {
    nombre: perfil?.nombre ?? '',
    apellido: perfil?.apellido ?? '',
    email: perfil?.email ?? '',
    dni: perfil?.dni ?? '',
    cargo: perfil?.cargo ?? '',
    matricula: perfil?.matricula ?? '',
    telefonoContacto: perfil?.telefonoContacto ?? '',
    fechaNacimiento: toDateInputValue(perfil?.fechaNacimiento),
    direccion: perfil?.direccion ?? '',
    telefono: perfil?.telefono ?? '',
    obraSocial: perfil?.obraSocial ?? '',
    numeroAfiliado: perfil?.numeroAfiliado ?? '',
  }
}

function validateLongitud(errors, field, value, max, label) {
  if (value.length > max) {
    errors[field] = `${label} no puede superar los ${max} caracteres.`
  }
}

function validate(form, rolNombre) {
  const errors = {}
  const nombre = form.nombre.trim()
  const apellido = form.apellido.trim()
  const email = form.email.trim()
  const dni = form.dni.trim()

  if (!nombre) {
    errors.nombre = 'El nombre es obligatorio.'
  } else {
    validateLongitud(errors, 'nombre', nombre, 100, 'El nombre')
  }

  if (!apellido) {
    errors.apellido = 'El apellido es obligatorio.'
  } else {
    validateLongitud(errors, 'apellido', apellido, 100, 'El apellido')
  }

  if (!email) {
    errors.email = 'El email es obligatorio.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Ingresá un email válido.'
  } else {
    validateLongitud(errors, 'email', email, 256, 'El email')
  }

  if (!dni) {
    errors.dni = 'El DNI es obligatorio.'
  } else if (!/^\d+$/.test(dni)) {
    errors.dni = 'El DNI debe contener solo números.'
  } else {
    validateLongitud(errors, 'dni', dni, 20, 'El DNI')
  }

  if (rolNombre === ROLES.ADMINISTRADOR) {
    const cargo = form.cargo.trim()

    if (!cargo) {
      errors.cargo = 'El cargo es obligatorio para un administrador.'
    } else {
      validateLongitud(errors, 'cargo', cargo, 100, 'El cargo')
    }
  }

  if (rolNombre === ROLES.MEDICO) {
    const matricula = form.matricula.trim()

    if (!matricula) {
      errors.matricula = 'La matrícula es obligatoria para un médico.'
    } else {
      validateLongitud(
        errors,
        'matricula',
        matricula,
        50,
        'La matrícula',
      )
    }

    validateLongitud(
      errors,
      'telefonoContacto',
      form.telefonoContacto.trim(),
      30,
      'El teléfono de contacto',
    )
  }

  if (rolNombre === ROLES.PACIENTE) {
    if (!form.fechaNacimiento) {
      errors.fechaNacimiento = 'La fecha de nacimiento es obligatoria.'
    } else if (form.fechaNacimiento > getToday()) {
      errors.fechaNacimiento =
        'La fecha de nacimiento no puede ser futura.'
    }

    validateLongitud(
      errors,
      'direccion',
      form.direccion.trim(),
      200,
      'La dirección',
    )
    validateLongitud(errors, 'telefono', form.telefono.trim(), 30, 'El teléfono')
    validateLongitud(
      errors,
      'obraSocial',
      form.obraSocial.trim(),
      100,
      'La obra social',
    )
    validateLongitud(
      errors,
      'numeroAfiliado',
      form.numeroAfiliado.trim(),
      50,
      'El número de afiliado',
    )
  }

  return errors
}

function buildPayload(form, rolNombre) {
  const payload = {
    nombre: form.nombre.trim(),
    apellido: form.apellido.trim(),
    email: form.email.trim(),
    dni: form.dni.trim(),
  }

  if (rolNombre === ROLES.ADMINISTRADOR) {
    payload.cargo = form.cargo.trim()
  }

  if (rolNombre === ROLES.MEDICO) {
    payload.matricula = form.matricula.trim()
    payload.telefonoContacto = form.telefonoContacto.trim()
  }

  if (rolNombre === ROLES.PACIENTE) {
    payload.fechaNacimiento = form.fechaNacimiento
    payload.direccion = form.direccion.trim()
    payload.telefono = form.telefono.trim()
    payload.obraSocial = form.obraSocial.trim()
    payload.numeroAfiliado = form.numeroAfiliado.trim()
  }

  return payload
}

export default function PerfilFormulario({ perfil, onGuardar }) {
  const [form, setForm] = useState(() => buildInitialForm(perfil))
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const rolNombre = perfil?.rolNombre ?? ''
  const esAdministrador = rolNombre === ROLES.ADMINISTRADOR
  const esMedico = rolNombre === ROLES.MEDICO
  const esPaciente = rolNombre === ROLES.PACIENTE

  function handleChange(event) {
    const { name, value } = event.target

    setForm((actual) => ({ ...actual, [name]: value }))
    setErrors((actual) => ({ ...actual, [name]: '' }))
    setGeneralError('')
  }

  function handleDescartar() {
    setForm(buildInitialForm(perfil))
    setErrors({})
    setGeneralError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setGeneralError('')

    const validationErrors = validate(form, rolNombre)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setEnviando(true)

    try {
      const actualizado = await onGuardar(buildPayload(form, rolNombre))

      setForm(buildInitialForm(actualizado))
      setErrors({})
      setGeneralError('')
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      setErrors((actual) => ({ ...actual, ...fieldErrors }))
      setGeneralError(
        Object.keys(fieldErrors).length > 0
          ? ''
          : error?.message || 'No se pudo actualizar el perfil.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="perfil-form" onSubmit={handleSubmit} noValidate>
      <Alert variant="info" title="Datos de acceso">
        El email es el identificador con el que iniciás sesión y el DNI debe ser
        único. Si modificás alguno, se validará contra las cuentas existentes.
      </Alert>

      <section className="perfil-section">
        <h2>Datos de la cuenta</h2>

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor="perfil-nombre">Nombre</label>
            <input
              id="perfil-nombre"
              name="nombre"
              type="text"
              autoComplete="given-name"
              maxLength={100}
              value={form.nombre}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.nombre)}
              aria-describedby={errors.nombre ? 'perfil-nombre-error' : undefined}
            />
            {errors.nombre && (
              <p className="form-error" id="perfil-nombre-error">
                {errors.nombre}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="perfil-apellido">Apellido</label>
            <input
              id="perfil-apellido"
              name="apellido"
              type="text"
              autoComplete="family-name"
              maxLength={100}
              value={form.apellido}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.apellido)}
              aria-describedby={
                errors.apellido ? 'perfil-apellido-error' : undefined
              }
            />
            {errors.apellido && (
              <p className="form-error" id="perfil-apellido-error">
                {errors.apellido}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="perfil-email">Email</label>
            <input
              id="perfil-email"
              name="email"
              type="email"
              autoComplete="email"
              maxLength={256}
              value={form.email}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'perfil-email-error' : undefined}
            />
            {errors.email && (
              <p className="form-error" id="perfil-email-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="perfil-dni">DNI</label>
            <input
              id="perfil-dni"
              name="dni"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={20}
              value={form.dni}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.dni)}
              aria-describedby={errors.dni ? 'perfil-dni-error' : undefined}
            />
            {errors.dni && (
              <p className="form-error" id="perfil-dni-error">
                {errors.dni}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="perfil-rol">Rol</label>
            <input
              id="perfil-rol"
              type="text"
              value={getRoleLabel(rolNombre)}
              disabled
            />
            <p className="form-hint">El rol no se modifica desde el perfil.</p>
          </div>

          <div className="form-field">
            <label htmlFor="perfil-estado">Estado</label>
            <input
              id="perfil-estado"
              type="text"
              value={perfil?.estado ?? ''}
              disabled
            />
            <p className="form-hint">
              El estado de la cuenta lo gestiona un administrador.
            </p>
          </div>

          <div className="form-field">
            <label htmlFor="perfil-fecha-creacion">Fecha de alta</label>
            <input
              id="perfil-fecha-creacion"
              type="text"
              value={formatFecha(perfil?.fechaCreacion)}
              disabled
            />
          </div>
        </div>
      </section>

      {(esAdministrador || esMedico || esPaciente) && (
        <section className="perfil-section">
          <h2>{ROLE_SECTION_TITLES[rolNombre]}</h2>

          {esAdministrador && (
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="perfil-cargo">Cargo</label>
                <input
                  id="perfil-cargo"
                  name="cargo"
                  type="text"
                  maxLength={100}
                  value={form.cargo}
                  onChange={handleChange}
                  disabled={enviando}
                  aria-invalid={Boolean(errors.cargo)}
                  aria-describedby={
                    errors.cargo ? 'perfil-cargo-error' : undefined
                  }
                />
                {errors.cargo && (
                  <p className="form-error" id="perfil-cargo-error">
                    {errors.cargo}
                  </p>
                )}
              </div>
            </div>
          )}

          {esMedico && (
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="perfil-matricula">Matrícula</label>
                <input
                  id="perfil-matricula"
                  name="matricula"
                  type="text"
                  maxLength={50}
                  value={form.matricula}
                  onChange={handleChange}
                  disabled={enviando}
                  aria-invalid={Boolean(errors.matricula)}
                  aria-describedby={
                    errors.matricula ? 'perfil-matricula-error' : undefined
                  }
                />
                {errors.matricula && (
                  <p className="form-error" id="perfil-matricula-error">
                    {errors.matricula}
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="perfil-telefono-contacto">
                  Teléfono de contacto
                </label>
                <input
                  id="perfil-telefono-contacto"
                  name="telefonoContacto"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  value={form.telefonoContacto}
                  onChange={handleChange}
                  disabled={enviando}
                  aria-invalid={Boolean(errors.telefonoContacto)}
                  aria-describedby={
                    errors.telefonoContacto
                      ? 'perfil-telefono-contacto-error'
                      : undefined
                  }
                />
                {errors.telefonoContacto && (
                  <p
                    className="form-error"
                    id="perfil-telefono-contacto-error"
                  >
                    {errors.telefonoContacto}
                  </p>
                )}
              </div>
            </div>
          )}

          {esPaciente && (
            <>
              <div className="form-grid">
                <div className="form-field">
                  <label htmlFor="perfil-fecha-nacimiento">
                    Fecha de nacimiento
                  </label>
                  <input
                    id="perfil-fecha-nacimiento"
                    name="fechaNacimiento"
                    type="date"
                    autoComplete="bday"
                    max={getToday()}
                    value={form.fechaNacimiento}
                    onChange={handleChange}
                    disabled={enviando}
                    aria-invalid={Boolean(errors.fechaNacimiento)}
                    aria-describedby={
                      errors.fechaNacimiento
                        ? 'perfil-fecha-nacimiento-error'
                        : undefined
                    }
                  />
                  {errors.fechaNacimiento && (
                    <p
                      className="form-error"
                      id="perfil-fecha-nacimiento-error"
                    >
                      {errors.fechaNacimiento}
                    </p>
                  )}
                </div>
              </div>

              <fieldset className="form-fieldset">
                <legend>Datos opcionales</legend>
                <div className="form-grid">
                  <div className="form-field">
                    <label htmlFor="perfil-direccion">Dirección</label>
                    <input
                      id="perfil-direccion"
                      name="direccion"
                      type="text"
                      autoComplete="street-address"
                      maxLength={200}
                      value={form.direccion}
                      onChange={handleChange}
                      disabled={enviando}
                      aria-invalid={Boolean(errors.direccion)}
                      aria-describedby={
                        errors.direccion
                          ? 'perfil-direccion-error'
                          : undefined
                      }
                    />
                    {errors.direccion && (
                      <p className="form-error" id="perfil-direccion-error">
                        {errors.direccion}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="perfil-telefono">Teléfono</label>
                    <input
                      id="perfil-telefono"
                      name="telefono"
                      type="tel"
                      autoComplete="tel"
                      maxLength={30}
                      value={form.telefono}
                      onChange={handleChange}
                      disabled={enviando}
                      aria-invalid={Boolean(errors.telefono)}
                      aria-describedby={
                        errors.telefono ? 'perfil-telefono-error' : undefined
                      }
                    />
                    {errors.telefono && (
                      <p className="form-error" id="perfil-telefono-error">
                        {errors.telefono}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="perfil-obra-social">Obra social</label>
                    <input
                      id="perfil-obra-social"
                      name="obraSocial"
                      type="text"
                      maxLength={100}
                      value={form.obraSocial}
                      onChange={handleChange}
                      disabled={enviando}
                      aria-invalid={Boolean(errors.obraSocial)}
                      aria-describedby={
                        errors.obraSocial
                          ? 'perfil-obra-social-error'
                          : undefined
                      }
                    />
                    {errors.obraSocial && (
                      <p className="form-error" id="perfil-obra-social-error">
                        {errors.obraSocial}
                      </p>
                    )}
                  </div>

                  <div className="form-field">
                    <label htmlFor="perfil-numero-afiliado">
                      Número de afiliado
                    </label>
                    <input
                      id="perfil-numero-afiliado"
                      name="numeroAfiliado"
                      type="text"
                      maxLength={50}
                      value={form.numeroAfiliado}
                      onChange={handleChange}
                      disabled={enviando}
                      aria-invalid={Boolean(errors.numeroAfiliado)}
                      aria-describedby={
                        errors.numeroAfiliado
                          ? 'perfil-numero-afiliado-error'
                          : undefined
                      }
                    />
                    {errors.numeroAfiliado && (
                      <p
                        className="form-error"
                        id="perfil-numero-afiliado-error"
                      >
                        {errors.numeroAfiliado}
                      </p>
                    )}
                  </div>
                </div>
              </fieldset>
            </>
          )}
        </section>
      )}

      {generalError && (
        <p className="form-alert" role="alert">
          {generalError}
        </p>
      )}

      <div className="perfil-actions">
        <button
          type="button"
          className="perfil-button perfil-button--ghost"
          onClick={handleDescartar}
          disabled={enviando}
        >
          Descartar cambios
        </button>
        <button
          type="submit"
          className="perfil-button perfil-button--primary"
          disabled={enviando}
        >
          {enviando ? 'Guardando...' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}

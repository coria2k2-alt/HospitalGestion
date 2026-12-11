import { useState } from 'react'
import { useAuth } from '../context/AuthContext.js'
import { getFieldErrors } from '../services/authService.js'

const INITIAL_FORM = {
  nombre: '',
  apellido: '',
  email: '',
  dni: '',
  password: '',
  confirmarPassword: '',
  fechaNacimiento: '',
  direccion: '',
  telefono: '',
  obraSocial: '',
  numeroAfiliado: '',
}

const CAMPOS_OPCIONALES = [
  'direccion',
  'telefono',
  'obraSocial',
  'numeroAfiliado',
]

function getToday() {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${today.getFullYear()}-${month}-${day}`
}

function validate(form) {
  const errors = {}
  const email = form.email.trim()
  const dni = form.dni.trim()

  if (!form.nombre.trim()) {
    errors.nombre = 'El nombre es obligatorio.'
  }

  if (!form.apellido.trim()) {
    errors.apellido = 'El apellido es obligatorio.'
  }

  if (!email) {
    errors.email = 'El email es obligatorio.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Ingresá un email válido.'
  }

  if (!dni) {
    errors.dni = 'El DNI es obligatorio.'
  } else if (!/^\d+$/.test(dni)) {
    errors.dni = 'El DNI debe contener solo números.'
  }

  if (!form.password) {
    errors.password = 'La contraseña es obligatoria.'
  } else if (form.password.length < 8) {
    errors.password = 'La contraseña debe tener al menos 8 caracteres.'
  }

  if (!form.confirmarPassword) {
    errors.confirmarPassword = 'Repetí la contraseña.'
  } else if (form.password !== form.confirmarPassword) {
    errors.confirmarPassword = 'Las contraseñas no coinciden.'
  }

  if (!form.fechaNacimiento) {
    errors.fechaNacimiento = 'La fecha de nacimiento es obligatoria.'
  } else if (form.fechaNacimiento > getToday()) {
    errors.fechaNacimiento = 'La fecha de nacimiento no puede ser futura.'
  }

  return errors
}

function buildPayload(form) {
  const payload = {
    nombre: form.nombre.trim(),
    apellido: form.apellido.trim(),
    email: form.email.trim(),
    dni: form.dni.trim(),
    password: form.password,
    fechaNacimiento: form.fechaNacimiento,
  }

  for (const field of CAMPOS_OPCIONALES) {
    const value = form[field].trim()
    if (value) {
      payload[field] = value
    }
  }

  return payload
}

export default function Register({ onIrALogin }) {
  const { register } = useAuth()
  const [form, setForm] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [enviando, setEnviando] = useState(false)

  function handleChange(event) {
    const { name, value } = event.target
    setForm((actual) => ({ ...actual, [name]: value }))
    setErrors((actual) => ({ ...actual, [name]: '' }))
    setGeneralError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setGeneralError('')

    const validationErrors = validate(form)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setEnviando(true)

    try {
      await register(buildPayload(form))
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      setErrors(fieldErrors)
      setGeneralError(
        Object.keys(fieldErrors).length > 0
          ? ''
          : error?.message || 'No se pudo completar el registro.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-card auth-card--wide">
        <p className="auth-eyebrow">Sistema de Gestión Hospitalaria</p>
        <h1>Registro de paciente</h1>
        <p className="auth-subtitle">
          Creá tu cuenta para reservar turnos y consultar tu historial.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="register-nombre">Nombre</label>
              <input
                id="register-nombre"
                name="nombre"
                type="text"
                autoComplete="given-name"
                value={form.nombre}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.nombre)}
                aria-describedby={
                  errors.nombre ? 'register-nombre-error' : undefined
                }
              />
              {errors.nombre && (
                <p className="form-error" id="register-nombre-error">
                  {errors.nombre}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="register-apellido">Apellido</label>
              <input
                id="register-apellido"
                name="apellido"
                type="text"
                autoComplete="family-name"
                value={form.apellido}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.apellido)}
                aria-describedby={
                  errors.apellido ? 'register-apellido-error' : undefined
                }
              />
              {errors.apellido && (
                <p className="form-error" id="register-apellido-error">
                  {errors.apellido}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? 'register-email-error' : undefined
                }
              />
              {errors.email && (
                <p className="form-error" id="register-email-error">
                  {errors.email}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="register-dni">DNI</label>
              <input
                id="register-dni"
                name="dni"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={form.dni}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.dni)}
                aria-describedby={
                  errors.dni ? 'register-dni-error' : undefined
                }
              />
              {errors.dni && (
                <p className="form-error" id="register-dni-error">
                  {errors.dni}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="register-password">Contraseña</label>
              <input
                id="register-password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? 'register-password-error' : undefined
                }
              />
              <p className="form-hint">Mínimo 8 caracteres.</p>
              {errors.password && (
                <p className="form-error" id="register-password-error">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="register-confirmar-password">
                Confirmar contraseña
              </label>
              <input
                id="register-confirmar-password"
                name="confirmarPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmarPassword}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.confirmarPassword)}
                aria-describedby={
                  errors.confirmarPassword
                    ? 'register-confirmar-password-error'
                    : undefined
                }
              />
              {errors.confirmarPassword && (
                <p className="form-error" id="register-confirmar-password-error">
                  {errors.confirmarPassword}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="register-fecha-nacimiento">
                Fecha de nacimiento
              </label>
              <input
                id="register-fecha-nacimiento"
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
                    ? 'register-fecha-nacimiento-error'
                    : undefined
                }
              />
              {errors.fechaNacimiento && (
                <p className="form-error" id="register-fecha-nacimiento-error">
                  {errors.fechaNacimiento}
                </p>
              )}
            </div>
          </div>

          <fieldset className="form-fieldset">
            <legend>Datos opcionales</legend>
            <div className="form-grid">
              <div className="form-field">
                <label htmlFor="register-direccion">Dirección</label>
                <input
                  id="register-direccion"
                  name="direccion"
                  type="text"
                  autoComplete="street-address"
                  value={form.direccion}
                  onChange={handleChange}
                  disabled={enviando}
                />
              </div>

              <div className="form-field">
                <label htmlFor="register-telefono">Teléfono</label>
                <input
                  id="register-telefono"
                  name="telefono"
                  type="tel"
                  autoComplete="tel"
                  value={form.telefono}
                  onChange={handleChange}
                  disabled={enviando}
                />
              </div>

              <div className="form-field">
                <label htmlFor="register-obra-social">Obra social</label>
                <input
                  id="register-obra-social"
                  name="obraSocial"
                  type="text"
                  value={form.obraSocial}
                  onChange={handleChange}
                  disabled={enviando}
                />
              </div>

              <div className="form-field">
                <label htmlFor="register-numero-afiliado">
                  Número de afiliado
                </label>
                <input
                  id="register-numero-afiliado"
                  name="numeroAfiliado"
                  type="text"
                  value={form.numeroAfiliado}
                  onChange={handleChange}
                  disabled={enviando}
                />
              </div>
            </div>
          </fieldset>

          {generalError && (
            <p className="form-alert" role="alert">
              {generalError}
            </p>
          )}

          <button className="auth-submit" type="submit" disabled={enviando}>
            {enviando ? 'Creando cuenta...' : 'Crear cuenta'}
          </button>
        </form>

        <p className="auth-switch">
          ¿Ya tenés cuenta?{' '}
          <button type="button" className="auth-link" onClick={onIrALogin}>
            Iniciá sesión
          </button>
        </p>
      </section>
    </main>
  )
}

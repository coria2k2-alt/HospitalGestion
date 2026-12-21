import { useState } from 'react'
import { Link } from 'react-router'
import Alert from '../components/ui/Alert.jsx'
import ThemeToggle from '../components/ui/ThemeToggle.jsx'
import { useAuth } from '../context/AuthContext.js'
import { getFieldErrors } from '../services/authService.js'

const INITIAL_FORM = {
  email: '',
  password: '',
}

function validate(form) {
  const errors = {}
  const email = form.email.trim()

  if (!email) {
    errors.email = 'El email es obligatorio.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Ingresá un email válido.'
  }

  if (!form.password) {
    errors.password = 'La contraseña es obligatoria.'
  }

  return errors
}

export default function Login() {
  const { login, sesionExpirada } = useAuth()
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
      await login({
        email: form.email.trim(),
        password: form.password,
      })
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      setErrors(fieldErrors)
      setGeneralError(
        Object.keys(fieldErrors).length > 0
          ? ''
          : error?.message || 'No se pudo iniciar sesión.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="auth-shell auth-shell--login">
      <ThemeToggle className="theme-toggle--login" />
      <section className="auth-card">
        <p className="auth-eyebrow">Sistema de Gestión Hospitalaria</p>
        <h1>Iniciar sesión</h1>
        <p className="auth-subtitle">
          Ingresá con el email y la contraseña de tu cuenta.
        </p>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
            />
            {errors.email && (
              <p className="form-error" id="login-email-error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Contraseña</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={form.password}
              onChange={handleChange}
              disabled={enviando}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? 'login-password-error' : undefined
              }
            />
            {errors.password && (
              <p className="form-error" id="login-password-error">
                {errors.password}
              </p>
            )}
          </div>

          {sesionExpirada && !generalError && (
            <Alert variant="error" title="Sesión expirada">
              Tu sesión expiró. Iniciá sesión nuevamente.
            </Alert>
          )}

          {generalError && (
            <p className="form-alert" role="alert">
              {generalError}
            </p>
          )}

          <button className="auth-submit" type="submit" disabled={enviando}>
            {enviando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <p className="auth-switch">
          ¿No tenés cuenta?{' '}
          <Link className="auth-link" to="/register">
            Registrate como paciente
          </Link>
        </p>
      </section>
    </main>
  )
}

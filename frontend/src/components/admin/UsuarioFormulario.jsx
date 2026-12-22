import { useEffect, useState } from 'react'
import { getFieldErrors } from '../../services/apiErrors.js'
import {
  normalizarEspecialidad,
  obtenerEspecialidades,
} from '../../services/especialidadesService.js'
import {
  ESTADOS_USUARIO,
  ROLES_CREABLES,
  getRoleId,
  getRoleLabel,
} from '../../services/usuariosService.js'

function resolveRolInicial(rolInicial) {
  if (rolInicial === null || rolInicial === undefined || rolInicial === '') {
    return ROLES_CREABLES[0].id
  }

  const porNombre = ROLES_CREABLES.find(
    (rol) =>
      rol.nombre.toLowerCase() === String(rolInicial).trim().toLowerCase(),
  )

  if (porNombre) {
    return porNombre.id
  }

  const porId = ROLES_CREABLES.find((rol) => rol.id === Number(rolInicial))
  return porId?.id ?? ROLES_CREABLES[0].id
}

function buildInitialForm(modo, usuario, rolInicial) {
  return {
    rolId: usuario?.rolId ?? resolveRolInicial(rolInicial),
    estado: usuario?.estado ?? ESTADOS_USUARIO.Activo,
    nombre: usuario?.nombre ?? '',
    apellido: usuario?.apellido ?? '',
    email: usuario?.email ?? '',
    dni: usuario?.dni ?? '',
    password: '',
    confirmarPassword: '',
    cargo: '',
    matricula: usuario?.matricula ?? '',
    telefonoContacto: usuario?.telefonoContacto ?? '',
    especialidadId:
      usuario?.especialidadId !== null && usuario?.especialidadId !== undefined
        ? String(usuario.especialidadId)
        : '',
  }
}

function getRoleName(rolId) {
  return ROLES_CREABLES.find((rol) => rol.id === Number(rolId))?.nombre ?? ''
}

function validate(form, modo) {
  const errors = {}
  const email = form.email.trim()
  const dni = form.dni.trim()
  const rol = getRoleName(form.rolId)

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

  if (modo === 'crear') {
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

    if (rol === 'Administrador' && !form.cargo.trim()) {
      errors.cargo = 'El cargo es obligatorio para un administrador.'
    }
  }

  if (rol === 'Medico') {
    if (!form.matricula.trim()) {
      errors.matricula = 'La matrícula es obligatoria para un médico.'
    } else if (form.matricula.trim().length > 50) {
      errors.matricula = 'La matrícula no puede superar los 50 caracteres.'
    }

    if (form.telefonoContacto.trim().length > 30) {
      errors.telefonoContacto =
        'El teléfono de contacto no puede superar los 30 caracteres.'
    }

    if (modo === 'crear' && !String(form.especialidadId ?? '').trim()) {
      errors.especialidadId =
        'Seleccioná una especialidad para el médico.'
    }
  }

  return errors
}

function buildPayload(form, modo) {
  const payload = {
    nombre: form.nombre.trim(),
    apellido: form.apellido.trim(),
    email: form.email.trim(),
    dni: form.dni.trim(),
  }
  const rol = getRoleName(form.rolId)

  if (modo === 'editar') {
    const edicionPayload = { ...payload, estado: form.estado }

    if (rol === 'Medico') {
      edicionPayload.matricula = form.matricula.trim()
      edicionPayload.telefonoContacto = form.telefonoContacto.trim()

      if (String(form.especialidadId ?? '').trim() !== '') {
        edicionPayload.especialidadId = Number(form.especialidadId)
      }
    }

    return edicionPayload
  }

  payload.password = form.password
  payload.rolId = getRoleId(rol)

  if (rol === 'Administrador') {
    payload.cargo = form.cargo.trim()
  }

  if (rol === 'Medico') {
    payload.matricula = form.matricula.trim()
    payload.telefonoContacto = form.telefonoContacto.trim()
    payload.especialidadId = Number(form.especialidadId)
  }

  return payload
}

export default function UsuarioFormulario({
  modo = 'crear',
  usuario = null,
  rolInicial = null,
  onGuardar,
  onCancelar,
}) {
  const [form, setForm] = useState(() =>
    buildInitialForm(modo, usuario, rolInicial),
  )
  const [errors, setErrors] = useState({})
  const [generalError, setGeneralError] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [especialidades, setEspecialidades] = useState([])
  const [cargandoEspecialidades, setCargandoEspecialidades] = useState(true)
  const [errorEspecialidades, setErrorEspecialidades] = useState('')
  const [recargaEspecialidades, setRecargaEspecialidades] = useState(0)

  const rolSeleccionado = getRoleName(form.rolId)
  const esEdicion = modo === 'editar'
  const especialidadesDisponibles = especialidades.filter(
    (especialidad) =>
      especialidad.activa ||
      Number(especialidad.id) === Number(form.especialidadId),
  )

  useEffect(() => {
    if (rolSeleccionado !== 'Medico') {
      return undefined
    }

    const controller = new AbortController()

    async function cargarEspecialidades() {
      setCargandoEspecialidades(true)
      setErrorEspecialidades('')

      try {
        const data = await obtenerEspecialidades({
          signal: controller.signal,
        })

        if (!controller.signal.aborted) {
          const lista = (Array.isArray(data) ? data : [])
            .map(normalizarEspecialidad)
            .filter((especialidad) => especialidad.id)

          setEspecialidades(lista)
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setEspecialidades([])
          setErrorEspecialidades(
            requestError?.message ||
              'No se pudieron cargar las especialidades.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoEspecialidades(false)
        }
      }
    }

    cargarEspecialidades()

    return () => {
      controller.abort()
    }
  }, [rolSeleccionado, recargaEspecialidades])

  function handleChange(event) {
    const { name, value } = event.target

    setForm((actual) => ({ ...actual, [name]: value }))
    setErrors((actual) => ({ ...actual, [name]: '' }))
    setGeneralError('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setGeneralError('')

    const validationErrors = validate(form, modo)
    setErrors(validationErrors)

    if (Object.keys(validationErrors).length > 0) {
      return
    }

    setEnviando(true)

    try {
      await onGuardar(buildPayload(form, modo))
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      setErrors((actual) => ({ ...actual, ...fieldErrors }))
      setGeneralError(
        Object.keys(fieldErrors).length > 0
          ? ''
          : error?.message || 'No se pudo guardar el usuario.',
      )
    } finally {
      setEnviando(false)
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        {!esEdicion && (
          <div className="form-field">
            <label htmlFor="usuario-rol">Rol</label>
            <select
              id="usuario-rol"
              name="rolId"
              value={form.rolId}
              onChange={handleChange}
              disabled={enviando}
            >
              {ROLES_CREABLES.map((rol) => (
                <option key={rol.id} value={rol.id}>
                  {rol.label}
                </option>
              ))}
            </select>
            <p className="form-hint">
              El alta administrativa solo permite Administrador o Médico.
            </p>
          </div>
        )}

        {esEdicion && (
          <div className="form-field">
            <label htmlFor="usuario-rol-lectura">Rol</label>
            <input
              id="usuario-rol-lectura"
              type="text"
              value={getRoleLabel(usuario?.rolNombre)}
              disabled
            />
            <p className="form-hint">El rol no se modifica desde la edición.</p>
          </div>
        )}

        {esEdicion && (
          <div className="form-field">
            <label htmlFor="usuario-estado-lectura">Estado</label>
            <input
              id="usuario-estado-lectura"
              type="text"
              value={form.estado}
              disabled
            />
            <p className="form-hint">
              Usá las acciones del listado para activar o desactivar.
            </p>
          </div>
        )}

        <div className="form-field">
          <label htmlFor="usuario-nombre">Nombre</label>
          <input
            id="usuario-nombre"
            name="nombre"
            type="text"
            autoComplete="given-name"
            value={form.nombre}
            onChange={handleChange}
            disabled={enviando}
            aria-invalid={Boolean(errors.nombre)}
            aria-describedby={errors.nombre ? 'usuario-nombre-error' : undefined}
          />
          {errors.nombre && (
            <p className="form-error" id="usuario-nombre-error">
              {errors.nombre}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="usuario-apellido">Apellido</label>
          <input
            id="usuario-apellido"
            name="apellido"
            type="text"
            autoComplete="family-name"
            value={form.apellido}
            onChange={handleChange}
            disabled={enviando}
            aria-invalid={Boolean(errors.apellido)}
            aria-describedby={
              errors.apellido ? 'usuario-apellido-error' : undefined
            }
          />
          {errors.apellido && (
            <p className="form-error" id="usuario-apellido-error">
              {errors.apellido}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="usuario-email">Email</label>
          <input
            id="usuario-email"
            name="email"
            type="email"
            autoComplete="email"
            value={form.email}
            onChange={handleChange}
            disabled={enviando}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'usuario-email-error' : undefined}
          />
          {errors.email && (
            <p className="form-error" id="usuario-email-error">
              {errors.email}
            </p>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="usuario-dni">DNI</label>
          <input
            id="usuario-dni"
            name="dni"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={form.dni}
            onChange={handleChange}
            disabled={enviando}
            aria-invalid={Boolean(errors.dni)}
            aria-describedby={errors.dni ? 'usuario-dni-error' : undefined}
          />
          {errors.dni && (
            <p className="form-error" id="usuario-dni-error">
              {errors.dni}
            </p>
          )}
        </div>

        {!esEdicion && (
          <>
            <div className="form-field">
              <label htmlFor="usuario-password">Contraseña</label>
              <input
                id="usuario-password"
                name="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? 'usuario-password-error' : undefined
                }
              />
              <p className="form-hint">Mínimo 8 caracteres.</p>
              {errors.password && (
                <p className="form-error" id="usuario-password-error">
                  {errors.password}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="usuario-confirmar-password">
                Confirmar contraseña
              </label>
              <input
                id="usuario-confirmar-password"
                name="confirmarPassword"
                type="password"
                autoComplete="new-password"
                value={form.confirmarPassword}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.confirmarPassword)}
                aria-describedby={
                  errors.confirmarPassword
                    ? 'usuario-confirmar-password-error'
                    : undefined
                }
              />
              {errors.confirmarPassword && (
                <p className="form-error" id="usuario-confirmar-password-error">
                  {errors.confirmarPassword}
                </p>
              )}
            </div>

            {rolSeleccionado === 'Administrador' && (
              <div className="form-field">
                <label htmlFor="usuario-cargo">Cargo</label>
                <input
                  id="usuario-cargo"
                  name="cargo"
                  type="text"
                  value={form.cargo}
                  onChange={handleChange}
                  disabled={enviando}
                  aria-invalid={Boolean(errors.cargo)}
                  aria-describedby={
                    errors.cargo ? 'usuario-cargo-error' : undefined
                  }
                />
                {errors.cargo && (
                  <p className="form-error" id="usuario-cargo-error">
                    {errors.cargo}
                  </p>
                )}
              </div>
            )}

          </>
        )}

        {rolSeleccionado === 'Medico' && (
          <>
            <div className="form-field">
              <label htmlFor="usuario-matricula">Matrícula</label>
              <input
                id="usuario-matricula"
                name="matricula"
                type="text"
                value={form.matricula}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.matricula)}
                aria-describedby={
                  errors.matricula ? 'usuario-matricula-error' : undefined
                }
              />
              {errors.matricula && (
                <p className="form-error" id="usuario-matricula-error">
                  {errors.matricula}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="usuario-especialidad">Especialidad</label>
              <select
                id="usuario-especialidad"
                name="especialidadId"
                value={form.especialidadId}
                onChange={handleChange}
                disabled={enviando || cargandoEspecialidades}
                aria-invalid={Boolean(errors.especialidadId)}
                aria-describedby={
                  errors.especialidadId
                    ? 'usuario-especialidad-error'
                    : 'usuario-especialidad-hint'
                }
              >
                <option value="">
                  {esEdicion
                    ? 'Sin especialidad asignada'
                    : 'Seleccioná una especialidad'}
                </option>
                {especialidadesDisponibles.map((especialidad) => (
                  <option key={especialidad.id} value={especialidad.id}>
                    {especialidad.nombre}
                    {especialidad.activa ? '' : ' (inactiva)'}
                  </option>
                ))}
              </select>
              <p className="form-hint" id="usuario-especialidad-hint">
                {cargandoEspecialidades
                  ? 'Cargando especialidades...'
                  : 'Especialidad principal asignada al profesional.'}
              </p>
              {errorEspecialidades && (
                <p className="form-error" role="alert">
                  {errorEspecialidades}{' '}
                  <button
                    type="button"
                    className="admin-button admin-button--ghost admin-button--small"
                    onClick={() => setRecargaEspecialidades((actual) => actual + 1)}
                  >
                    Reintentar
                  </button>
                </p>
              )}
              {errors.especialidadId && (
                <p className="form-error" id="usuario-especialidad-error">
                  {errors.especialidadId}
                </p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="usuario-telefono-contacto">
                Teléfono de contacto
              </label>
              <input
                id="usuario-telefono-contacto"
                name="telefonoContacto"
                type="tel"
                value={form.telefonoContacto}
                onChange={handleChange}
                disabled={enviando}
                aria-invalid={Boolean(errors.telefonoContacto)}
                aria-describedby={
                  errors.telefonoContacto
                    ? 'usuario-telefono-contacto-error'
                    : undefined
                }
              />
              {errors.telefonoContacto && (
                <p
                  className="form-error"
                  id="usuario-telefono-contacto-error"
                >
                  {errors.telefonoContacto}
                </p>
              )}
            </div>
          </>
        )}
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
          onClick={onCancelar}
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
              : 'Crear usuario'}
        </button>
      </div>
    </form>
  )
}

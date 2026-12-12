import { useState } from 'react'
import { Link } from 'react-router'
import {
  ESTADOS_USUARIO,
  getRoleLabel,
} from '../../services/usuariosService.js'

const dateFormatter = new Intl.DateTimeFormat('es-AR', {
  dateStyle: 'medium',
})

function formatFecha(value) {
  if (!value) {
    return '—'
  }

  const fecha = new Date(value)
  return Number.isNaN(fecha.getTime()) ? '—' : dateFormatter.format(fecha)
}

function getNextState(estado) {
  return estado === ESTADOS_USUARIO.Activo
    ? ESTADOS_USUARIO.Inactivo
    : ESTADOS_USUARIO.Activo
}

function getActionLabel(estado) {
  return estado === ESTADOS_USUARIO.Activo ? 'Desactivar' : 'Activar'
}

export default function UsuariosTabla({
  usuarios,
  usuarioActualId,
  cambiandoId,
  onCambiarEstado,
}) {
  const [confirmandoId, setConfirmandoId] = useState(null)

  function esUsuarioActual(usuario) {
    return Number(usuario.id) === Number(usuarioActualId)
  }

  function handleAccion(usuario) {
    const siguienteEstado = getNextState(usuario.estado)

    if (siguienteEstado === ESTADOS_USUARIO.Inactivo) {
      setConfirmandoId(usuario.id)
      return
    }

    onCambiarEstado(usuario, siguienteEstado)
  }

  function confirmarDesactivacion(usuario) {
    setConfirmandoId(null)
    onCambiarEstado(usuario, ESTADOS_USUARIO.Inactivo)
  }

  return (
    <div className="admin-table-wrapper">
      <table className="admin-table">
        <caption className="admin-visually-hidden">
          Listado de usuarios del sistema
        </caption>
        <thead>
          <tr>
            <th scope="col">Usuario</th>
            <th scope="col">DNI</th>
            <th scope="col">Rol</th>
            <th scope="col">Estado</th>
            <th scope="col">Alta</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {usuarios.map((usuario) => {
            const esActual = esUsuarioActual(usuario)
            const procesando = Number(cambiandoId) === Number(usuario.id)
            const confirmando = Number(confirmandoId) === Number(usuario.id)
            const siguienteEstado = getNextState(usuario.estado)

            return (
              <tr key={usuario.id}>
                <td>
                  <div className="admin-user-cell">
                    <span className="admin-user-name">
                      {usuario.nombre} {usuario.apellido}
                    </span>
                    <span className="admin-user-email">{usuario.email}</span>
                  </div>
                </td>
                <td>{usuario.dni}</td>
                <td>{getRoleLabel(usuario.rolNombre)}</td>
                <td>
                  <span
                    className={`status-badge status-badge--${usuario.estado.toLowerCase()}`}
                  >
                    {usuario.estado}
                  </span>
                </td>
                <td>{formatFecha(usuario.fechaCreacion)}</td>
                <td>
                  <div className="admin-row-actions">
                    <Link
                      className="admin-button admin-button--ghost admin-button--small"
                      to={`/admin/usuarios/${usuario.id}/editar`}
                    >
                      Editar
                    </Link>

                    {esActual ? (
                      <button
                        type="button"
                        className="admin-button admin-button--ghost admin-button--small"
                        disabled
                        title="No podés cambiar el estado de tu propia cuenta."
                      >
                        Estado propio
                      </button>
                    ) : confirmando ? (
                      <span className="admin-inline-confirm">
                        <span>¿Desactivar?</span>
                        <button
                          type="button"
                          className="admin-button admin-button--danger admin-button--small"
                          onClick={() => confirmarDesactivacion(usuario)}
                          disabled={procesando}
                        >
                          Sí
                        </button>
                        <button
                          type="button"
                          className="admin-button admin-button--ghost admin-button--small"
                          onClick={() => setConfirmandoId(null)}
                          disabled={procesando}
                        >
                          No
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`admin-button admin-button--small ${
                          siguienteEstado === ESTADOS_USUARIO.Inactivo
                            ? 'admin-button--danger'
                            : 'admin-button--primary'
                        }`}
                        onClick={() => handleAccion(usuario)}
                        disabled={procesando}
                      >
                        {procesando
                          ? 'Procesando...'
                          : getActionLabel(usuario.estado)}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

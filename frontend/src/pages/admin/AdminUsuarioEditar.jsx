import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import UsuarioFormulario from '../../components/admin/UsuarioFormulario.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useAuth } from '../../context/AuthContext.js'
import {
  actualizarUsuario,
  obtenerUsuario,
} from '../../services/usuariosService.js'

export default function AdminUsuarioEditar() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { usuario: usuarioSesion, actualizarUsuarioSesion } = useAuth()
  const [usuario, setUsuario] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const esMedico = usuario?.rolNombre === 'Medico'
  const destino = esMedico ? '/admin/medicos' : '/admin/usuarios'

  useEffect(() => {
    const controller = new AbortController()

    async function cargarUsuario() {
      setCargando(true)
      setError('')

      try {
        const data = await obtenerUsuario(id, { signal: controller.signal })
        setUsuario(data)
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        setError(
          requestError?.message || 'No se pudo cargar el usuario indicado.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarUsuario()

    return () => {
      controller.abort()
    }
  }, [id])

  async function handleGuardar(payload) {
    const actualizado = await actualizarUsuario(id, payload)

    if (Number(id) === Number(usuarioSesion?.usuarioId)) {
      actualizarUsuarioSesion({
        email: actualizado.email,
        nombreCompleto: `${actualizado.nombre} ${actualizado.apellido}`.trim(),
      })
    }

    navigate(destino, {
      state: {
        exito: esMedico
          ? 'Médico actualizado correctamente.'
          : 'Usuario actualizado correctamente.',
      },
    })
  }

  return (
    <section className="page">
      <header className="page-header">
        <Link className="admin-back-link" to={destino}>
          ← Volver al listado
        </Link>
        <p className="page-eyebrow">Administración</p>
        <h1>{esMedico ? 'Editar médico' : 'Editar usuario'}</h1>
        <p className="page-subtitle">
          {esMedico
            ? 'Actualizá los datos del profesional, su matrícula y su especialidad asignada. El rol y el estado se gestionan desde otras acciones.'
            : 'Actualizá los datos comunes de la cuenta. El rol y el estado se gestionan desde otras acciones.'}
        </p>
      </header>

      {cargando && <LoadingState mensaje="Cargando usuario..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudo cargar el usuario">
          {error}
        </Alert>
      )}

      {!cargando && !error && usuario && (
        <div className="admin-form-card">
          <UsuarioFormulario
            modo="editar"
            usuario={usuario}
            onGuardar={handleGuardar}
            onCancelar={() => navigate(destino)}
          />
        </div>
      )}
    </section>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import UsuariosFiltros from '../../components/admin/UsuariosFiltros.jsx'
import UsuariosTabla from '../../components/admin/UsuariosTabla.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useAuth } from '../../context/AuthContext.js'
import {
  USUARIOS_POR_PAGINA,
  cambiarEstadoUsuario,
  listarUsuarios,
} from '../../services/usuariosService.js'

const FILTROS_INICIALES = {
  rol: '',
  estado: '',
  busqueda: '',
}

export default function AdminUsuarios() {
  const { usuario } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [usuarios, setUsuarios] = useState([])
  const [filtros, setFiltros] = useState(FILTROS_INICIALES)
  const [pagina, setPagina] = useState(1)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [exito, setExito] = useState(() => location.state?.exito ?? '')
  const [cambiandoId, setCambiandoId] = useState(null)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    if (!location.state?.exito) {
      return
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setCargando(true)
      setError('')

      try {
        const data = await listarUsuarios(filtros, {
          signal: controller.signal,
        })
        const lista = Array.isArray(data) ? data : []
        const paginasDisponibles = Math.max(
          1,
          Math.ceil(lista.length / USUARIOS_POR_PAGINA),
        )

        setUsuarios(lista)
        setPagina((actual) =>
          actual > paginasDisponibles ? paginasDisponibles : actual,
        )
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        setUsuarios([])
        setError(
          requestError?.message || 'No se pudieron cargar los usuarios.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }, 300)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [filtros, recarga])

  const totalPaginas = Math.max(
    1,
    Math.ceil(usuarios.length / USUARIOS_POR_PAGINA),
  )

  const usuariosPagina = useMemo(() => {
    const inicio = (pagina - 1) * USUARIOS_POR_PAGINA
    return usuarios.slice(inicio, inicio + USUARIOS_POR_PAGINA)
  }, [usuarios, pagina])

  function handleFiltroChange(name, value) {
    setFiltros((actual) => ({ ...actual, [name]: value }))
    setPagina(1)
    setExito('')
  }

  function handleLimpiarFiltros() {
    setFiltros(FILTROS_INICIALES)
    setPagina(1)
    setExito('')
  }

  async function handleCambiarEstado(usuarioObjetivo, estado) {
    if (Number(usuarioObjetivo.id) === Number(usuario?.usuarioId)) {
      return
    }

    setCambiandoId(usuarioObjetivo.id)
    setError('')
    setExito('')

    try {
      await cambiarEstadoUsuario(usuarioObjetivo.id, estado)
      setExito(
        `Usuario ${usuarioObjetivo.nombre} ${usuarioObjetivo.apellido} ${
          estado === 'Activo' ? 'activado' : 'desactivado'
        } correctamente.`,
      )
      setRecarga((actual) => actual + 1)
    } catch (requestError) {
      setError(
        requestError?.message || 'No se pudo cambiar el estado del usuario.',
      )
    } finally {
      setCambiandoId(null)
    }
  }

  return (
    <section className="page">
      <header className="page-header page-header--row">
        <div>
          <p className="page-eyebrow">Administración</p>
          <h1>Usuarios</h1>
          <p className="page-subtitle">
            Gestioná administradores, médicos y pacientes registrados.
          </p>
        </div>

        <Link
          className="admin-button admin-button--primary"
          to="/admin/usuarios/nuevo"
        >
          Nuevo usuario
        </Link>
      </header>

      <UsuariosFiltros
        filtros={filtros}
        onChange={handleFiltroChange}
        onLimpiar={handleLimpiarFiltros}
        disabled={cargando}
      />

      {exito && (
        <Alert variant="success" title="Operación completada">
          {exito}
        </Alert>
      )}

      {error && (
        <Alert variant="error" title="No se pudo completar la operación">
          {error}
        </Alert>
      )}

      {cargando ? (
        <LoadingState mensaje="Cargando usuarios..." />
      ) : usuarios.length === 0 ? (
        <Alert variant="info" title="Sin resultados">
          No hay usuarios que coincidan con los filtros seleccionados.
        </Alert>
      ) : (
        <>
          <UsuariosTabla
            usuarios={usuariosPagina}
            usuarioActualId={usuario?.usuarioId}
            cambiandoId={cambiandoId}
            onCambiarEstado={handleCambiarEstado}
          />

          <nav className="admin-pagination" aria-label="Paginación de usuarios">
            <button
              type="button"
              className="admin-button admin-button--ghost admin-button--small"
              onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
              disabled={pagina === 1 || cambiandoId !== null}
            >
              Anterior
            </button>

            <span className="admin-page-info">
              Página {pagina} de {totalPaginas} · {usuarios.length} usuarios
            </span>

            <button
              type="button"
              className="admin-button admin-button--ghost admin-button--small"
              onClick={() =>
                setPagina((actual) => Math.min(totalPaginas, actual + 1))
              }
              disabled={pagina === totalPaginas || cambiandoId !== null}
            >
              Siguiente
            </button>
          </nav>
        </>
      )}
    </section>
  )
}

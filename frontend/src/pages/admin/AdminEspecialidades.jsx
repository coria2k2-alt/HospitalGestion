import { useEffect, useMemo, useState } from 'react'
import EspecialidadModal from '../../components/admin/EspecialidadModal.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import {
  actualizarEspecialidad,
  cambiarEstadoEspecialidad,
  crearEspecialidad,
  normalizarEspecialidad,
  obtenerEspecialidades,
} from '../../services/especialidadesService.js'
import { normalizarTexto } from '../../services/navigationSearch.js'

export default function AdminEspecialidades() {
  const [especialidades, setEspecialidades] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)
  const [busqueda, setBusqueda] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')
  const [exito, setExito] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)
  const [cambiandoId, setCambiandoId] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarEspecialidades() {
      setCargando(true)
      setError('')

      try {
        const data = await obtenerEspecialidades({ signal: controller.signal })

        if (!controller.signal.aborted) {
          const lista = (Array.isArray(data) ? data : [])
            .map(normalizarEspecialidad)
            .filter((especialidad) => especialidad.id !== null)
            .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
          setEspecialidades(lista)
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setEspecialidades([])
          setError(
            requestError?.message ||
              'No se pudieron cargar las especialidades.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarEspecialidades()

    return () => {
      controller.abort()
    }
  }, [recarga])

  const visibles = useMemo(() => {
    const terminos = normalizarTexto(busqueda).split(/\s+/).filter(Boolean)

    return especialidades.filter((especialidad) => {
      if (estadoFiltro === 'activas' && !especialidad.activa) {
        return false
      }

      if (estadoFiltro === 'inactivas' && especialidad.activa) {
        return false
      }

      if (terminos.length === 0) {
        return true
      }

      const texto = normalizarTexto(
        `${especialidad.nombre} ${especialidad.descripcion}`,
      )

      return terminos.every((termino) => texto.includes(termino))
    })
  }, [especialidades, busqueda, estadoFiltro])

  function abrirNueva() {
    setEditando(null)
    setExito('')
    setErrorAccion('')
    setModalAbierto(true)
  }

  function abrirEditar(especialidad) {
    setEditando(especialidad)
    setExito('')
    setErrorAccion('')
    setModalAbierto(true)
  }

  function cerrarModal() {
    setModalAbierto(false)
    setEditando(null)
  }

  async function handleGuardar(payload) {
    if (editando) {
      await actualizarEspecialidad(editando.id, payload)
      setExito('Especialidad actualizada correctamente.')
    } else {
      await crearEspecialidad(payload)
      setExito('Especialidad creada correctamente.')
    }

    setModalAbierto(false)
    setEditando(null)
    setRecarga((actual) => actual + 1)
  }

  async function handleCambiarEstado(especialidad) {
    setCambiandoId(especialidad.id)
    setErrorAccion('')
    setExito('')

    try {
      await cambiarEstadoEspecialidad(especialidad.id, !especialidad.activa)
      setExito(
        `Especialidad “${especialidad.nombre}” ${
          especialidad.activa ? 'desactivada' : 'activada'
        } correctamente.`,
      )
      setRecarga((actual) => actual + 1)
    } catch (requestError) {
      setErrorAccion(
        requestError?.message ||
          'No se pudo cambiar el estado de la especialidad.',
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
          <h1>Especialidades</h1>
          <p className="page-subtitle">
            Gestioná el catálogo de especialidades, la duración de sus turnos y
            su disponibilidad para reservas.
          </p>
        </div>

        <button
          type="button"
          className="admin-button admin-button--primary"
          onClick={abrirNueva}
        >
          Nueva especialidad
        </button>
      </header>

      {exito && (
        <Alert variant="success" title="Operación completada">
          {exito}
        </Alert>
      )}

      {errorAccion && (
        <Alert variant="error" title="No se pudo completar la operación">
          {errorAccion}
        </Alert>
      )}

      {cargando && <LoadingState mensaje="Cargando especialidades..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar las especialidades">
          {error}{' '}
          <button
            type="button"
            className="admin-button admin-button--ghost admin-button--small"
            onClick={() => setRecarga((actual) => actual + 1)}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && !error && especialidades.length === 0 && (
        <Alert variant="info" title="Sin especialidades registradas">
          Todavía no hay especialidades en el catálogo. Creá la primera desde
          “Nueva especialidad”.
        </Alert>
      )}

      {!cargando && !error && especialidades.length > 0 && (
        <>
          <section className="admin-toolbar" aria-label="Filtros de especialidades">
            <div className="admin-filters admin-filters--two">
              <div className="form-field">
                <label htmlFor="especialidades-filtro-estado">Estado</label>
                <select
                  id="especialidades-filtro-estado"
                  value={estadoFiltro}
                  onChange={(event) => setEstadoFiltro(event.target.value)}
                >
                  <option value="">Todas</option>
                  <option value="activas">Solo activas</option>
                  <option value="inactivas">Solo inactivas</option>
                </select>
              </div>

              <div className="form-field admin-search-field">
                <label htmlFor="especialidades-filtro-busqueda">Buscar</label>
                <input
                  id="especialidades-filtro-busqueda"
                  type="search"
                  placeholder="Nombre o descripción"
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                />
              </div>
            </div>

            <span className="admin-page-info" aria-live="polite">
              {visibles.length} de {especialidades.length} especialidades
            </span>
          </section>

          {visibles.length === 0 ? (
            <Alert variant="info" title="Sin resultados">
              No hay especialidades que coincidan con los filtros seleccionados.
            </Alert>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <caption className="admin-visually-hidden">
                  Catálogo de especialidades del hospital
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Especialidad</th>
                    <th scope="col">Duración del turno</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((especialidad) => {
                    const procesando =
                      Number(cambiandoId) === Number(especialidad.id)

                    return (
                      <tr key={especialidad.id}>
                        <td>
                          <div className="admin-user-cell">
                            <span className="admin-user-name">
                              {especialidad.nombre}
                            </span>
                            <span className="admin-user-email">
                              {especialidad.descripcion ||
                                'Sin descripción cargada'}
                            </span>
                          </div>
                        </td>
                        <td>
                          {especialidad.duracionTurnoMinutos
                            ? `${especialidad.duracionTurnoMinutos} min`
                            : '—'}
                        </td>
                        <td>
                          <span
                            className={`status-badge status-badge--${
                              especialidad.activa ? 'activo' : 'inactivo'
                            }`}
                          >
                            {especialidad.activa ? 'Activa' : 'Inactiva'}
                          </span>
                        </td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-button admin-button--ghost admin-button--small"
                              onClick={() => abrirEditar(especialidad)}
                              disabled={procesando}
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              className={`admin-button admin-button--small ${
                                especialidad.activa
                                  ? 'admin-button--danger'
                                  : 'admin-button--primary'
                              }`}
                              onClick={() => handleCambiarEstado(especialidad)}
                              disabled={procesando}
                            >
                              {procesando
                                ? 'Procesando...'
                                : especialidad.activa
                                  ? 'Desactivar'
                                  : 'Activar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {modalAbierto && (
        <EspecialidadModal
          especialidad={editando}
          onGuardar={handleGuardar}
          onClose={cerrarModal}
        />
      )}
    </section>
  )
}

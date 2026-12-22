import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import {
  normalizarMedicoGestion,
  obtenerMedicosGestion,
} from '../../services/medicosService.js'
import { normalizarTexto } from '../../services/navigationSearch.js'

const ESTADOS_FILTRO = ['Activo', 'Inactivo', 'Pendiente']

function getEstadoBadgeClass(estado) {
  const normalizado = String(estado ?? '').toLowerCase()
  return ['activo', 'inactivo', 'pendiente'].includes(normalizado)
    ? normalizado
    : 'pendiente'
}

export default function AdminMedicos() {
  const location = useLocation()
  const navigate = useNavigate()
  const [medicos, setMedicos] = useState([])
  const [exito] = useState(() => location.state?.exito ?? '')
  const [busqueda, setBusqueda] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    if (!location.state?.exito) {
      return
    }

    navigate(location.pathname, { replace: true, state: null })
  }, [location.state, location.pathname, navigate])

  useEffect(() => {
    const controller = new AbortController()

    async function cargarMedicos() {
      setCargando(true)
      setError('')

      try {
        const data = await obtenerMedicosGestion({ signal: controller.signal })

        if (!controller.signal.aborted) {
          const lista = (Array.isArray(data) ? data : [])
            .map(normalizarMedicoGestion)
            .filter(Boolean)
          setMedicos(lista)
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setMedicos([])
          setError(
            requestError?.message || 'No se pudieron cargar los médicos.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarMedicos()

    return () => {
      controller.abort()
    }
  }, [recarga])

  const visibles = useMemo(() => {
    const terminos = normalizarTexto(busqueda).split(/\s+/).filter(Boolean)

    return medicos.filter((medico) => {
      if (estadoFiltro && medico.estado !== estadoFiltro) {
        return false
      }

      if (terminos.length === 0) {
        return true
      }

      const texto = normalizarTexto(
        [
          medico.nombreCompleto,
          medico.email,
          medico.dni,
          medico.matricula,
          medico.especialidadAsignadaNombre,
          ...medico.especialidades,
        ].join(' '),
      )

      return terminos.every((termino) => texto.includes(termino))
    })
  }, [medicos, busqueda, estadoFiltro])

  return (
    <section className="page">
      <header className="page-header page-header--row">
        <div>
          <p className="page-eyebrow">Administración</p>
          <h1>Médicos</h1>
          <p className="page-subtitle">
            Profesionales registrados, matrícula, especialidad asignada, estado
            y especialidades con agenda activa.
          </p>
        </div>

        <div className="admin-row-actions">
          <Link
            className="admin-button admin-button--ghost"
            to="/admin/agendas"
          >
            Gestionar agendas
          </Link>
          <Link
            className="admin-button admin-button--primary"
            to="/admin/usuarios/nuevo?rol=Medico"
          >
            Nuevo médico
          </Link>
        </div>
      </header>

      {exito && (
        <Alert variant="success" title="Operación completada">
          {exito}
        </Alert>
      )}

      {cargando && <LoadingState mensaje="Cargando médicos..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar los médicos">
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

      {!cargando && !error && medicos.length === 0 && (
        <Alert variant="info" title="Sin médicos registrados">
          Todavía no hay usuarios con rol Médico. Creá el primero desde “Nuevo
          médico”.
        </Alert>
      )}

      {!cargando && !error && medicos.length > 0 && (
        <>
          <section className="admin-toolbar" aria-label="Filtros de médicos">
            <div className="admin-filters admin-filters--two">
              <div className="form-field">
                <label htmlFor="medicos-filtro-estado">Estado</label>
                <select
                  id="medicos-filtro-estado"
                  value={estadoFiltro}
                  onChange={(event) => setEstadoFiltro(event.target.value)}
                >
                  <option value="">Todos los estados</option>
                  {ESTADOS_FILTRO.map((estado) => (
                    <option key={estado} value={estado}>
                      {estado}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field admin-search-field">
                <label htmlFor="medicos-filtro-busqueda">Buscar</label>
                <input
                  id="medicos-filtro-busqueda"
                  type="search"
                  placeholder="Nombre, email, DNI, matrícula o especialidad"
                  value={busqueda}
                  onChange={(event) => setBusqueda(event.target.value)}
                />
              </div>
            </div>

            <span className="admin-page-info" aria-live="polite">
              {visibles.length} de {medicos.length} médicos
            </span>
          </section>

          {visibles.length === 0 ? (
            <Alert variant="info" title="Sin resultados">
              No hay médicos que coincidan con los filtros seleccionados.
            </Alert>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <caption className="admin-visually-hidden">
                  Listado de médicos del sistema
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Médico</th>
                    <th scope="col">Matrícula</th>
                    <th scope="col">Especialidad asignada</th>
                    <th scope="col">Contacto</th>
                    <th scope="col">Especialidades con agenda activa</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((medico) => (
                    <tr key={medico.id}>
                      <td>
                        <div className="admin-user-cell">
                          <span className="admin-user-name">
                            {medico.nombreCompleto || `Médico ${medico.id}`}
                          </span>
                          <span className="admin-user-email">
                            {medico.email || 'Sin email'}
                          </span>
                        </div>
                      </td>
                      <td>{medico.matricula || '—'}</td>
                      <td>
                        {medico.especialidadAsignadaNombre ? (
                          <span className="admin-tag">
                            {medico.especialidadAsignadaNombre}
                          </span>
                        ) : (
                          <span className="admin-user-email">
                            Sin especialidad asignada
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="admin-user-cell">
                          <span>{medico.telefonoContacto || 'Sin teléfono'}</span>
                          <span className="admin-user-email">
                            DNI {medico.dni || '—'}
                          </span>
                        </div>
                      </td>
                      <td>
                        {medico.especialidades.length > 0 ? (
                          <div className="admin-tag-list">
                            {medico.especialidades.map((especialidad) => (
                              <span className="admin-tag" key={especialidad}>
                                {especialidad}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="admin-user-email">
                            Sin agenda configurada
                          </span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`status-badge status-badge--${getEstadoBadgeClass(
                            medico.estado,
                          )}`}
                        >
                          {medico.estado}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          {medico.usuarioId && (
                            <Link
                              className="admin-button admin-button--ghost admin-button--small"
                              to={`/admin/usuarios/${medico.usuarioId}/editar`}
                            >
                              Editar
                            </Link>
                          )}
                          <Link
                            className="admin-button admin-button--ghost admin-button--small"
                            to={`/admin/agendas?medicoId=${medico.id}`}
                          >
                            Agenda
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}

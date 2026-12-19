import { useMemo, useState } from 'react'
import Alert from '../../components/ui/Alert.jsx'
import {
  CONSULTORIOS_DEMO,
  ESTADOS_CONSULTORIO_INFO,
} from '../../data/consultoriosDemo.js'
import { normalizarTexto } from '../../services/navigationSearch.js'

const ESTADOS_FILTRO = ['Disponible', 'En uso', 'Mantenimiento']

export default function AdminConsultorios() {
  const [busqueda, setBusqueda] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')

  const visibles = useMemo(() => {
    const terminos = normalizarTexto(busqueda).split(/\s+/).filter(Boolean)

    return CONSULTORIOS_DEMO.filter((consultorio) => {
      if (estadoFiltro && consultorio.estado !== estadoFiltro) {
        return false
      }

      if (terminos.length === 0) {
        return true
      }

      const texto = normalizarTexto(
        [
          consultorio.codigo,
          consultorio.nombre,
          consultorio.ubicacion,
          consultorio.equipamiento,
          ...consultorio.especialidades,
        ].join(' '),
      )

      return terminos.every((termino) => texto.includes(termino))
    })
  }, [busqueda, estadoFiltro])

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Administración</p>
        <h1>Consultorios</h1>
        <p className="page-subtitle">
          Catálogo de espacios físicos del hospital para consulta y
          demostración de la organización de la infraestructura.
        </p>
      </header>

      <Alert variant="info" title="Catálogo de demostración (solo lectura)">
        Estos consultorios son datos de ejemplo del frontend. Todavía no se
        persisten en el backend ni se vinculan con turnos o agendas reales; no
        se pueden crear, editar ni eliminar desde el sistema.
      </Alert>

      <section className="admin-toolbar" aria-label="Filtros de consultorios">
        <div className="admin-filters admin-filters--two">
          <div className="form-field">
            <label htmlFor="consultorios-filtro-estado">Estado</label>
            <select
              id="consultorios-filtro-estado"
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
            <label htmlFor="consultorios-filtro-busqueda">Buscar</label>
            <input
              id="consultorios-filtro-busqueda"
              type="search"
              placeholder="Código, nombre, ubicación, especialidad o equipamiento"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
            />
          </div>
        </div>

        <span className="admin-page-info" aria-live="polite">
          {visibles.length} de {CONSULTORIOS_DEMO.length} consultorios
        </span>
      </section>

      {visibles.length === 0 ? (
        <Alert variant="info" title="Sin resultados">
          No hay consultorios de demostración que coincidan con los filtros
          seleccionados.
        </Alert>
      ) : (
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <caption className="admin-visually-hidden">
              Catálogo de demostración de consultorios
            </caption>
            <thead>
              <tr>
                <th scope="col">Consultorio</th>
                <th scope="col">Ubicación</th>
                <th scope="col">Especialidades</th>
                <th scope="col">Equipamiento</th>
                <th scope="col">Estado</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((consultorio) => (
                <tr key={consultorio.id}>
                  <td>
                    <div className="admin-user-cell">
                      <span className="admin-user-name">
                        {consultorio.nombre}
                      </span>
                      <span className="admin-user-email">
                        Código {consultorio.codigo} · Demo
                      </span>
                    </div>
                  </td>
                  <td>{consultorio.ubicacion}</td>
                  <td>
                    <div className="admin-tag-list">
                      {consultorio.especialidades.map((especialidad) => (
                        <span className="admin-tag" key={especialidad}>
                          {especialidad}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>{consultorio.equipamiento}</td>
                  <td>
                    <span
                      className={`status-badge ${
                        ESTADOS_CONSULTORIO_INFO[consultorio.estado] ??
                        'status-badge--pendiente'
                      }`}
                    >
                      {consultorio.estado}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

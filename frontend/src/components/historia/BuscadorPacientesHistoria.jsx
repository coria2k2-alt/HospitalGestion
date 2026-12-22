import { useState } from 'react'
import Alert from '../ui/Alert.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import LoadingState from '../ui/LoadingState.jsx'

export default function BuscadorPacientesHistoria({
  busqueda,
  pacientes,
  total,
  pagina,
  totalPaginas,
  cargando,
  error,
  pacienteSeleccionadoId,
  onBuscar,
  onLimpiar,
  onCambiarPagina,
  onSeleccionar,
  onReintentar,
}) {
  const [texto, setTexto] = useState(busqueda)

  const handleSubmit = (event) => {
    event.preventDefault()
    onBuscar(texto)
  }

  const handleLimpiar = () => {
    setTexto('')
    onLimpiar()
  }

  const pacientesMostrados = Array.isArray(pacientes) ? pacientes : []
  const paginas = Math.max(1, totalPaginas ?? 1)
  const etiquetaTotal = `${total} ${total === 1 ? 'paciente' : 'pacientes'}`

  return (
    <aside className="historia-panel" aria-label="Pacientes vinculados">
      <div className="historia-panel-header">
        <div>
          <h2>Pacientes</h2>
          <p className="clinica-muted clinica-small">
            Solo pacientes con turnos o atenciones vinculados a tu perfil.
          </p>
        </div>
      </div>

      <form className="historia-search" onSubmit={handleSubmit} role="search">
        <label className="clinica-sr-only" htmlFor="historia-busqueda">
          Buscar paciente
        </label>
        <input
          id="historia-busqueda"
          className="historia-search-input"
          type="search"
          value={texto}
          onChange={(event) => setTexto(event.target.value)}
          placeholder="Nombre, apellido, DNI o email"
          autoComplete="off"
        />
        <div className="historia-search-actions">
          <button type="submit" className="perfil-button" disabled={cargando}>
            Buscar
          </button>
          {busqueda && (
            <button
              type="button"
              className="perfil-link-button"
              onClick={handleLimpiar}
              disabled={cargando}
            >
              Limpiar
            </button>
          )}
        </div>
      </form>

      {cargando && <LoadingState mensaje="Buscando pacientes..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar los pacientes">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={onReintentar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && !error && pacientesMostrados.length === 0 && (
        <EmptyState
          titulo="Sin pacientes"
          descripcion={
            busqueda
              ? 'No se encontraron pacientes vinculados con esa búsqueda.'
              : 'Todavía no tenés pacientes vinculados a tu agenda o atenciones.'
          }
        />
      )}

      {!cargando && !error && pacientesMostrados.length > 0 && (
        <>
          <ul className="historia-pacientes">
            {pacientesMostrados.map((paciente) => {
              const activo = paciente.pacienteId === pacienteSeleccionadoId

              return (
                <li key={paciente.pacienteId}>
                  <button
                    type="button"
                    className={`historia-paciente-button${
                      activo ? ' historia-paciente-button--activo' : ''
                    }`}
                    onClick={() => onSeleccionar(paciente.pacienteId)}
                    aria-pressed={activo}
                  >
                    <span className="historia-paciente-nombre">
                      {paciente.nombreCompleto || 'Paciente sin nombre'}
                    </span>
                    <span className="historia-paciente-meta">
                      DNI {paciente.dni || 'sin registrar'}
                    </span>
                    {paciente.obraSocial && (
                      <span className="historia-paciente-meta">
                        {paciente.obraSocial}
                      </span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>

          <div className="historia-paginacion">
            <button
              type="button"
              className="perfil-link-button"
              onClick={() => onCambiarPagina(pagina - 1)}
              disabled={cargando || pagina <= 1}
            >
              Anterior
            </button>
            <span className="clinica-muted clinica-small">
              Página {pagina} de {paginas} · {etiquetaTotal}
            </span>
            <button
              type="button"
              className="perfil-link-button"
              onClick={() => onCambiarPagina(pagina + 1)}
              disabled={cargando || pagina >= paginas}
            >
              Siguiente
            </button>
          </div>
        </>
      )}
    </aside>
  )
}

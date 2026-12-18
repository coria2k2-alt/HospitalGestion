export default function EspecialidadesFiltros({
  consulta,
  onChange,
  onLimpiar,
  total = 0,
  visibles = 0,
  disabled = false,
}) {
  function handleChange(event) {
    onChange(event.target.value)
  }

  return (
    <section
      className="especialidades-toolbar"
      aria-label="Filtros del catálogo de especialidades"
    >
      <div className="form-field especialidades-search-field">
        <label htmlFor="especialidades-busqueda">Buscar especialidad</label>
        <input
          id="especialidades-busqueda"
          type="search"
          placeholder="Nombre o descripción (por ejemplo, cardiología)"
          value={consulta}
          onChange={handleChange}
          disabled={disabled}
        />
      </div>

      <div className="especialidades-toolbar-meta">
        <p className="especialidades-count" aria-live="polite">
          {total === 0
            ? 'Sin especialidades disponibles'
            : `Mostrando ${visibles} de ${total} especialidades`}
        </p>
        <button
          type="button"
          className="especialidades-button especialidades-button--ghost"
          onClick={onLimpiar}
          disabled={disabled || consulta.trim() === ''}
        >
          Limpiar búsqueda
        </button>
      </div>
    </section>
  )
}

export default function RecetasFiltros({
  filtroPaciente,
  filtroDesde,
  filtroHasta,
  rangoInvalido,
  hayFiltros,
  onCambiarPaciente,
  onCambiarDesde,
  onCambiarHasta,
  onLimpiar,
}) {
  return (
    <form
      className="recetas-filtros"
      role="search"
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="clinica-field recetas-filtros-paciente">
        <label htmlFor="recetas-filtro-paciente">Paciente</label>
        <input
          id="recetas-filtro-paciente"
          type="search"
          value={filtroPaciente}
          onChange={(event) => onCambiarPaciente(event.target.value)}
          placeholder="Nombre o apellido"
          autoComplete="off"
        />
      </div>

      <div className="clinica-field">
        <label htmlFor="recetas-filtro-desde">Desde</label>
        <input
          id="recetas-filtro-desde"
          type="date"
          value={filtroDesde}
          onChange={(event) => onCambiarDesde(event.target.value)}
          aria-invalid={rangoInvalido ? 'true' : undefined}
        />
      </div>

      <div className="clinica-field">
        <label htmlFor="recetas-filtro-hasta">Hasta</label>
        <input
          id="recetas-filtro-hasta"
          type="date"
          value={filtroHasta}
          onChange={(event) => onCambiarHasta(event.target.value)}
          aria-invalid={rangoInvalido ? 'true' : undefined}
        />
      </div>

      <div className="recetas-filtros-acciones">
        <button
          type="button"
          className="perfil-link-button"
          onClick={onLimpiar}
          disabled={!hayFiltros}
        >
          Limpiar filtros
        </button>
      </div>
    </form>
  )
}

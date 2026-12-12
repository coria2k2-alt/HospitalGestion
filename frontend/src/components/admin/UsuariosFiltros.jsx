import {
  ESTADOS_FILTRO,
  ROLES_FILTRO,
} from '../../services/usuariosService.js'

export default function UsuariosFiltros({
  filtros,
  onChange,
  onLimpiar,
  disabled = false,
}) {
  function handleChange(event) {
    const { name, value } = event.target
    onChange(name, value)
  }

  return (
    <section className="admin-toolbar" aria-label="Filtros de usuarios">
      <div className="admin-filters">
        <div className="form-field">
          <label htmlFor="usuarios-filtro-rol">Rol</label>
          <select
            id="usuarios-filtro-rol"
            name="rol"
            value={filtros.rol}
            onChange={handleChange}
            disabled={disabled}
          >
            <option value="">Todos los roles</option>
            {ROLES_FILTRO.map((rol) => (
              <option key={rol.nombre} value={rol.nombre}>
                {rol.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="usuarios-filtro-estado">Estado</label>
          <select
            id="usuarios-filtro-estado"
            name="estado"
            value={filtros.estado}
            onChange={handleChange}
            disabled={disabled}
          >
            <option value="">Todos los estados</option>
            {ESTADOS_FILTRO.map((estado) => (
              <option key={estado.value} value={estado.value}>
                {estado.label}
              </option>
            ))}
          </select>
        </div>

        <div className="form-field admin-search-field">
          <label htmlFor="usuarios-filtro-busqueda">Buscar</label>
          <input
            id="usuarios-filtro-busqueda"
            name="busqueda"
            type="search"
            placeholder="Nombre, apellido, email o DNI"
            value={filtros.busqueda}
            onChange={handleChange}
            disabled={disabled}
          />
        </div>
      </div>

      <button
        type="button"
        className="admin-button admin-button--ghost"
        onClick={onLimpiar}
        disabled={disabled}
      >
        Limpiar filtros
      </button>
    </section>
  )
}

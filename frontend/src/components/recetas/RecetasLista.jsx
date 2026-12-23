import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function RecetasLista({
  recetas,
  onVerDetalle,
  mostrarPaciente = false,
  mostrarMedico = true,
}) {
  if (recetas.length === 0) {
    return (
      <div className="clinica-empty">
        <p>No hay recetas para mostrar.</p>
      </div>
    )
  }

  return (
    <div className="clinica-stack">
      {recetas.map((receta) => (
        <article className="clinica-card" key={receta.id}>
          <header className="clinica-card-header">
            <div>
              <p className="clinica-muted clinica-small">
                {formatFechaHoraLocal(receta.fechaEmision)}
              </p>
              <h2>Receta #{receta.id}</h2>
            </div>
            <span className="clinica-badge clinica-badge--neutral">
              {receta.items.length} medicamento
              {receta.items.length === 1 ? '' : 's'}
            </span>
          </header>

          {mostrarPaciente && (
            <p className="clinica-muted">
              Paciente: <strong>{receta.pacienteNombreCompleto}</strong>
            </p>
          )}

          {mostrarMedico && (
            <p className="clinica-muted">
              Médico: <strong>{receta.medicoNombreCompleto}</strong>
            </p>
          )}

          {receta.indicacionesGenerales && (
            <p>
              <strong>Indicaciones generales:</strong>{' '}
              {receta.indicacionesGenerales}
            </p>
          )}

          <ul className="clinica-item-list">
            {receta.items.map((item) => (
              <li key={item.id}>
                <strong>{item.medicamento}</strong>
                {item.dosis ? ` · ${item.dosis}` : ''}
                {item.frecuencia ? ` · ${item.frecuencia}` : ''}
                {item.duracion ? ` · ${item.duracion}` : ''}
              </li>
            ))}
          </ul>

          <div className="clinica-form-actions">
            <button
              type="button"
              className="perfil-button perfil-button--ghost"
              onClick={() => onVerDetalle(receta)}
            >
              Ver detalle
            </button>
          </div>
        </article>
      ))}
    </div>
  )
}

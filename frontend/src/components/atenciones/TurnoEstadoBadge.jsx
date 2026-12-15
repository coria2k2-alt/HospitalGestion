import { getEstadoTurnoNombre } from '../../services/atencionesService.js'

export default function TurnoEstadoBadge({ estado }) {
  const nombre = getEstadoTurnoNombre(estado)
  const clase = nombre ? nombre.toLowerCase() : 'neutral'

  return (
    <span className={`clinica-badge clinica-badge--turno-${clase}`}>
      {nombre || 'Sin estado'}
    </span>
  )
}

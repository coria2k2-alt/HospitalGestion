import { getEstadoTurnoInfo } from '../../services/turnosService.js'

export function EstadoTurnoBadge({ estado }) {
  const info = getEstadoTurnoInfo(estado)

  return (
    <span
      className={`clinica-badge ${info.claseCss}`}
      data-estado={info.nombre}
      aria-label={`Estado del turno: ${info.nombre}`}
    >
      <span className="clinica-badge-dot" aria-hidden="true" />
      <span>{info.nombre}</span>
    </span>
  )
}

export default EstadoTurnoBadge

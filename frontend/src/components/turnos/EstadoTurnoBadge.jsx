import { getEstadoTurnoInfo } from '../../services/turnosService.js'

export function EstadoTurnoBadge({ estado }) {
  const info = getEstadoTurnoInfo(estado)

  return (
    <span className={`clinica-badge ${info.claseCss}`}>
      {info.nombre}
    </span>
  )
}

export default EstadoTurnoBadge

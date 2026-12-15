import { getEstadoAtencionInfo } from '../../services/atencionesService.js'

export default function EstadoAtencionBadge({ estado }) {
  const info = getEstadoAtencionInfo(estado)

  return (
    <span className={`clinica-badge ${info.claseCss}`}>{info.nombre}</span>
  )
}

import {
  ESTADO_TURNO,
  normalizarEstadoTurno,
} from '../../services/turnosService.js'

export function puedeCancelarTurno(turno, ahora = new Date()) {
  const estado = normalizarEstadoTurno(turno?.estado)

  if (
    estado !== ESTADO_TURNO.RESERVADO &&
    estado !== ESTADO_TURNO.CONFIRMADO
  ) {
    return false
  }

  const fechaHoraInicio = new Date(turno?.fechaHoraInicio)

  if (Number.isNaN(fechaHoraInicio.getTime())) {
    return false
  }

  return fechaHoraInicio.getTime() > ahora.getTime()
}

export function obtenerMensajeErrorCancelacion(error) {
  switch (error?.status) {
    case 400:
      return (
        error.message ||
        'No se puede cancelar el turno en su estado actual.'
      )
    case 403:
      return 'No tenés permiso para cancelar este turno.'
    case 404:
      return 'No se encontró el turno. Actualizá el listado e intentá nuevamente.'
    case 409:
      return 'El turno fue modificado por otra operación. Actualizamos el listado; revisá el estado antes de reintentar.'
    case 0:
      return (
        error.message ||
        'No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.'
      )
    case 500:
      return 'Ocurrió un error inesperado al cancelar el turno. Intentá nuevamente en unos instantes.'
    default:
      return error?.message || 'No se pudo cancelar el turno.'
  }
}

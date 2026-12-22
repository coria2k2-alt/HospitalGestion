export function formatFechaLocalISO(fecha) {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export function getRangoSemanaActual(hoy = new Date()) {
  const fecha = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate())
  const diaSemana = fecha.getDay()
  const offsetLunes = diaSemana === 0 ? -6 : 1 - diaSemana
  const lunes = new Date(fecha)
  lunes.setDate(fecha.getDate() + offsetLunes)
  const domingo = new Date(lunes)
  domingo.setDate(lunes.getDate() + 6)

  return {
    desde: formatFechaLocalISO(lunes),
    hasta: formatFechaLocalISO(domingo),
  }
}

export function fechaLocalAIsoUtc(fecha, finDelDia = false) {
  const coincidencia = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha ?? ''))

  if (!coincidencia) {
    return null
  }

  const anio = Number(coincidencia[1])
  const mes = Number(coincidencia[2])
  const dia = Number(coincidencia[3])
  const fechaLocal = finDelDia
    ? new Date(anio, mes - 1, dia, 23, 59, 59, 999)
    : new Date(anio, mes - 1, dia, 0, 0, 0, 0)

  if (
    Number.isNaN(fechaLocal.getTime()) ||
    fechaLocal.getFullYear() !== anio ||
    fechaLocal.getMonth() !== mes - 1 ||
    fechaLocal.getDate() !== dia
  ) {
    return null
  }

  return fechaLocal.toISOString()
}

export function rangoFechasInvalido(desde, hasta) {
  return Boolean(desde && hasta && desde > hasta)
}

import {
  api,
  dedupeApiGet,
  invalidarGetEnVuelo,
} from './api.js'

export const DIAS_SEMANA = [
  { id: 1, nombre: 'Lunes' },
  { id: 2, nombre: 'Martes' },
  { id: 3, nombre: 'Miércoles' },
  { id: 4, nombre: 'Jueves' },
  { id: 5, nombre: 'Viernes' },
  { id: 6, nombre: 'Sábado' },
  { id: 7, nombre: 'Domingo' },
]

const DIAS_POR_NOMBRE = {
  lunes: 1,
  martes: 2,
  miercoles: 3,
  jueves: 4,
  viernes: 5,
  sabado: 6,
  domingo: 7,
}

export function normalizarDiaId(dia) {
  if (typeof dia === 'number') {
    return Number.isInteger(dia) && dia >= 1 && dia <= 7 ? dia : null
  }

  const texto = String(dia ?? '').trim()

  if (!texto) {
    return null
  }

  if (/^\d+$/.test(texto)) {
    return normalizarDiaId(Number(texto))
  }

  const normalizado = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

  return DIAS_POR_NOMBRE[normalizado] ?? null
}

export function getNombreDia(dia) {
  const diaId = normalizarDiaId(dia)
  const encontrado = DIAS_SEMANA.find((item) => item.id === diaId)
  return encontrado ? encontrado.nombre : `Día ${dia ?? ''}`.trim()
}

export function normalizarHoraParaInput(hora) {
  const coincidencia = String(hora ?? '').match(/^(\d{1,2}):(\d{2})/)

  if (!coincidencia) {
    return ''
  }

  return `${coincidencia[1].padStart(2, '0')}:${coincidencia[2]}`
}

function normalizarHora(horaStr) {
  const hora = normalizarHoraParaInput(horaStr)

  if (!hora) {
    return '00:00:00'
  }

  return `${hora}:00`
}

export function normalizarDisponibilidad(disponibilidad) {
  const id = Number(disponibilidad?.id)
  const medicoId = Number(disponibilidad?.medicoId)
  const especialidadId = Number(disponibilidad?.especialidadId)

  if (!Number.isInteger(id) || id <= 0) {
    return null
  }

  return {
    id,
    medicoId: Number.isInteger(medicoId) ? medicoId : null,
    especialidadId: Number.isInteger(especialidadId) ? especialidadId : null,
    especialidadNombre: String(disponibilidad?.especialidadNombre ?? '').trim(),
    dia: normalizarDiaId(disponibilidad?.dia),
    horaInicio: normalizarHoraParaInput(disponibilidad?.horaInicio),
    horaFin: normalizarHoraParaInput(disponibilidad?.horaFin),
    activa: disponibilidad?.activa !== false,
  }
}

export function obtenerDisponibilidadesPorMedico(
  medicoId,
  { soloActivas, signal } = {},
) {
  const query = new URLSearchParams()
  query.append('medicoId', String(medicoId))
  if (soloActivas !== undefined && soloActivas !== null) {
    query.append('soloActivas', String(soloActivas))
  }

  return dedupeApiGet(`/disponibilidades?${query.toString()}`, { signal })
}

export function obtenerDisponibilidadPorId(id, { signal } = {}) {
  return dedupeApiGet(`/disponibilidades/${id}`, { signal })
}

async function mutarDisponibilidades(ejecutar) {
  const prefijos = ['/disponibilidades', '/turnos', '/medicos']
  invalidarGetEnVuelo(...prefijos)

  try {
    return await ejecutar()
  } finally {
    invalidarGetEnVuelo(...prefijos)
  }
}

export function crearDisponibilidad(datos, { signal } = {}) {
  const payload = {
    ...datos,
    horaInicio: normalizarHora(datos.horaInicio),
    horaFin: normalizarHora(datos.horaFin),
  }

  return mutarDisponibilidades(() =>
    api.post('/disponibilidades', payload, { signal }),
  )
}

export function actualizarDisponibilidad(id, datos, { signal } = {}) {
  const payload = {
    ...datos,
    horaInicio: normalizarHora(datos.horaInicio),
    horaFin: normalizarHora(datos.horaFin),
  }

  return mutarDisponibilidades(() =>
    api.put(`/disponibilidades/${id}`, payload, { signal }),
  )
}

export function cambiarEstadoDisponibilidad(id, activa, { signal } = {}) {
  return mutarDisponibilidades(() =>
    api.patch(`/disponibilidades/${id}/estado`, { activa }, { signal }),
  )
}

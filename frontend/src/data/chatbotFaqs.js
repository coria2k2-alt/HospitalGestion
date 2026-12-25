import { HOSPITAL, INFO_INSTITUCIONAL } from '../components/home/homeContent.js'

function obtenerBloque(id) {
  return INFO_INSTITUCIONAL.find((bloque) => bloque.id === id) ?? null
}

export function obtenerItemsInstitucionales(id) {
  const bloque = obtenerBloque(id)
  return bloque?.items ?? []
}

export function obtenerDetalleInstitucional(id) {
  const bloque = obtenerBloque(id)

  if (!bloque) {
    return ''
  }

  return [bloque.description, ...(bloque.items ?? [])]
    .filter(Boolean)
    .join('\n')
}

export function obtenerRecomendacionUrgencia() {
  return (
    obtenerItemsInstitucionales('guia-pacientes').find((item) =>
      /urgencia/i.test(item),
    ) ?? ''
  )
}

export const ATAJOS_CHATBOT = [
  { id: 'turnos', etiqueta: 'Cómo sacar turno' },
  { id: 'especialidades', etiqueta: 'Especialidades' },
  { id: 'horarios', etiqueta: 'Horarios' },
  { id: 'guardia-contacto', etiqueta: 'Guardia y contacto' },
  {
    id: 'whatsapp',
    etiqueta: 'WhatsApp',
    requiereWhatsapp: true,
  },
]

export function getAtajosIniciales({ whatsappDisponible = false } = {}) {
  return ATAJOS_CHATBOT.filter(
    (atajo) => !atajo.requiereWhatsapp || whatsappDisponible,
  ).map((atajo) => atajo.etiqueta)
}

export function getMensajeBienvenida({ whatsappDisponible = false } = {}) {
  const canales = whatsappDisponible
    ? 'cómo sacar un turno, especialidades, horarios, guardia y contacto o WhatsApp'
    : 'cómo sacar un turno, especialidades, horarios o guardia y contacto'

  return `Hola. Soy el asistente virtual del ${HOSPITAL.nombre}. Puedo ayudarte con ${canales}. Elegí una opción o escribí tu consulta.`
}

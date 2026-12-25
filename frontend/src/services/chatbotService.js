import {
  getAtajosIniciales,
  getMensajeBienvenida,
  obtenerDetalleInstitucional,
  obtenerRecomendacionUrgencia,
} from '../data/chatbotFaqs.js'

const ROL_PACIENTE = 'Paciente'

const CLAVES_POR_INTENCION = {
  urgencia: ['guardia', 'urgencia', 'emergencia', '24'],
  turnos: ['turno', 'sacar', 'reserv', 'reprogram', 'cancel', 'cita'],
  especialidades: ['especialidad', 'equipo', 'medico', 'medica'],
  horarios: ['horario', 'atencion', 'abierto', 'abren', 'cierran'],
  whatsapp: ['whatsapp', 'wsp', 'wasap', 'mensaje', 'escrib'],
  contacto: [
    'contacto',
    'telefono',
    'llam',
    'email',
    'correo',
    'direccion',
    'ubicacion',
    'donde',
    'hablar',
    'humano',
    'comunic',
    'consultas',
  ],
}

const ORDEN_INTENCIONES = [
  'urgencia',
  'turnos',
  'especialidades',
  'horarios',
  'whatsapp',
  'contacto',
]

export function normalizarConsulta(texto) {
  return String(texto ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function contieneClave(consulta, claves) {
  const palabras = consulta.split(/[^a-z0-9]+/).filter(Boolean)

  return claves.some((clave) =>
    palabras.some((palabra) => palabra.startsWith(clave)),
  )
}

function detectarIntencion(consulta) {
  return (
    ORDEN_INTENCIONES.find((intencion) =>
      contieneClave(consulta, CLAVES_POR_INTENCION[intencion]),
    ) ?? null
  )
}

function crearRespuesta(texto, opciones, accion = null) {
  return {
    texto,
    sugerencias: getAtajosIniciales(opciones),
    accion,
  }
}

export async function responderConsulta(texto, opciones = {}) {
  const { rol = '', whatsappDisponible = false } = opciones
  const contexto = { whatsappDisponible }
  const consulta = normalizarConsulta(texto)

  if (!consulta) {
    return crearRespuesta(getMensajeBienvenida(contexto), contexto)
  }

  const intencion = detectarIntencion(consulta)
  const detalleContacto = obtenerDetalleInstitucional('guardia-contacto')

  if (intencion === 'urgencia') {
    const recomendacion = obtenerRecomendacionUrgencia()
    const textoRespuesta = [recomendacion, detalleContacto]
      .filter(Boolean)
      .join('\n\n')

    return crearRespuesta(textoRespuesta, contexto)
  }

  if (intencion === 'turnos') {
    const accion =
      rol === ROL_PACIENTE
        ? {
            tipo: 'ruta',
            to: '/paciente/turnos/nuevo',
            etiqueta: 'Sacar turno',
          }
        : null

    return crearRespuesta(
      `Según la guía para pacientes:\n${obtenerDetalleInstitucional('guia-pacientes')}`,
      contexto,
      accion,
    )
  }

  if (intencion === 'especialidades') {
    return crearRespuesta(
      'Podés consultar las especialidades y equipos disponibles en la sección Equipos y especialidades del portal.',
      contexto,
      {
        tipo: 'ruta',
        to: '/especialidades',
        etiqueta: 'Ver especialidades',
      },
    )
  }

  if (intencion === 'horarios') {
    return crearRespuesta(
      `La información institucional disponible sobre horarios y contacto es:\n${detalleContacto}\nPara otros horarios, consultá con el hospital por los canales de contacto.`,
      contexto,
    )
  }

  if (intencion === 'whatsapp') {
    if (whatsappDisponible) {
      return crearRespuesta(
        `Podés escribirnos por WhatsApp desde el botón de acceso directo. También podés comunicarte por los canales institucionales:\n${detalleContacto}`,
        contexto,
        { tipo: 'whatsapp' },
      )
    }

    return crearRespuesta(
      `El acceso directo por WhatsApp no está disponible en este momento. Podés comunicarte por los canales institucionales:\n${detalleContacto}`,
      contexto,
    )
  }

  if (intencion === 'contacto') {
    return crearRespuesta(
      `Estos son los datos de contacto institucionales:\n${detalleContacto}`,
      contexto,
      whatsappDisponible ? { tipo: 'whatsapp' } : null,
    )
  }

  const textoFallback = whatsappDisponible
    ? 'No tengo información cargada para esa consulta. Puedo ayudarte con turnos, especialidades, horarios, guardia y contacto o WhatsApp.'
    : 'No tengo información cargada para esa consulta. Puedo ayudarte con turnos, especialidades, horarios o guardia y contacto.'

  return crearRespuesta(textoFallback, contexto)
}

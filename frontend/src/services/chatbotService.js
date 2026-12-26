import { api } from './api.js'
import {
  getAtajosIniciales,
  getMensajeBienvenida,
  obtenerDetalleInstitucional,
  obtenerRecomendacionUrgencia,
} from '../data/chatbotFaqs.js'

const ROL_PACIENTE = 'Paciente'
const CHATBOT_BACKEND_PATH = '/chatbot/consulta'
export const CHATBOT_TIMEOUT_MS = 12000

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

class ErrorRespuestaChatbot extends Error {
  constructor() {
    super('La respuesta del asistente virtual no es válida.')
    this.name = 'ErrorRespuestaChatbot'
  }
}

function crearErrorAborto() {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('La consulta fue cancelada.', 'AbortError')
  }

  const error = new Error('La consulta fue cancelada.')
  error.name = 'AbortError'
  return error
}

function notificarModo(onModo, modo) {
  if (typeof onModo === 'function') {
    onModo(modo)
  }
}

export function isChatbotBackendEnabled(env = import.meta.env) {
  return env?.VITE_CHATBOT_BACKEND_ENABLED !== 'false'
}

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

function normalizarAccion(accion) {
  if (!accion || typeof accion !== 'object') {
    return null
  }

  if (typeof accion.tipo !== 'string' || !accion.tipo.trim()) {
    return null
  }

  const tipo = accion.tipo.trim()

  if (tipo === 'whatsapp') {
    return { tipo }
  }

  if (
    tipo === 'ruta' &&
    typeof accion.to === 'string' &&
    accion.to.trim() &&
    typeof accion.etiqueta === 'string' &&
    accion.etiqueta.trim()
  ) {
    return {
      tipo,
      to: accion.to.trim(),
      etiqueta: accion.etiqueta.trim(),
    }
  }

  return null
}

function normalizarRespuestaBackend(payload) {
  if (!payload || typeof payload !== 'object') {
    throw new ErrorRespuestaChatbot()
  }

  const texto = typeof payload.texto === 'string' ? payload.texto.trim() : ''

  if (!texto) {
    throw new ErrorRespuestaChatbot()
  }

  let sugerencias = []

  if (payload.sugerencias !== undefined && payload.sugerencias !== null) {
    if (!Array.isArray(payload.sugerencias)) {
      throw new ErrorRespuestaChatbot()
    }

    sugerencias = payload.sugerencias
      .filter((sugerencia) => typeof sugerencia === 'string')
      .map((sugerencia) => sugerencia.trim())
      .filter(Boolean)
  }

  return {
    texto,
    sugerencias,
    accion: normalizarAccion(payload.accion),
  }
}

async function solicitarBackend(mensaje, signal) {
  const controller = new AbortController()
  let timeoutId

  function alAbortar() {
    controller.abort()
  }

  if (signal) {
    if (signal.aborted) {
      throw crearErrorAborto()
    }

    signal.addEventListener('abort', alAbortar, { once: true })
  }

  timeoutId = setTimeout(() => {
    controller.abort()
  }, CHATBOT_TIMEOUT_MS)

  try {
    const payload = await api.post(
      CHATBOT_BACKEND_PATH,
      { mensaje },
      { signal: controller.signal },
    )

    return normalizarRespuestaBackend(payload)
  } finally {
    clearTimeout(timeoutId)
    signal?.removeEventListener('abort', alAbortar)
  }
}

function responderConsultaLocal(texto, opciones = {}) {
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

export async function responderConsulta(texto, opciones = {}) {
  const { signal, onModo } = opciones

  if (signal?.aborted) {
    throw crearErrorAborto()
  }

  const consulta = normalizarConsulta(texto)

  if (!consulta || !isChatbotBackendEnabled()) {
    notificarModo(onModo, 'local')
    return responderConsultaLocal(texto, opciones)
  }

  try {
    const respuesta = await solicitarBackend(consulta, signal)

    if (signal?.aborted) {
      throw crearErrorAborto()
    }

    notificarModo(onModo, 'backend')
    return respuesta
  } catch (error) {
    if (signal?.aborted) {
      throw crearErrorAborto()
    }

    if (error?.status === 401) {
      throw error
    }

    notificarModo(onModo, 'local')
    return responderConsultaLocal(texto, opciones)
  }
}

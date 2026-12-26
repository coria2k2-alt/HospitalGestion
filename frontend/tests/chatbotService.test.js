import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SESSION_EXPIRED_EVENT } from '../src/services/api.js'
import {
  CHATBOT_TIMEOUT_MS,
  isChatbotBackendEnabled,
  responderConsulta,
} from '../src/services/chatbotService.js'

function usarVentana(t, token = '') {
  const eventos = []
  const ventanaAnterior = globalThis.window

  globalThis.window = {
    localStorage: {
      getItem: (clave) => (clave === 'hg_token' ? token : null),
    },
    dispatchEvent: (evento) => {
      eventos.push(evento)
      return true
    },
  }

  t.after(() => {
    if (ventanaAnterior === undefined) {
      delete globalThis.window
    } else {
      globalThis.window = ventanaAnterior
    }
  })

  return eventos
}

function usarFetch(t, responder) {
  const fetchAnterior = globalThis.fetch
  const llamadas = []

  globalThis.fetch = (url, options) => {
    llamadas.push({ url, options })
    return responder(url, options, llamadas.length)
  }

  t.after(() => {
    globalThis.fetch = fetchAnterior
  })

  return llamadas
}

function respuestaJson(payload, status = 200, headers = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  })
}

test('isChatbotBackendEnabled solo deshabilita con false', () => {
  assert.equal(isChatbotBackendEnabled(undefined), true)
  assert.equal(isChatbotBackendEnabled({}), true)
  assert.equal(
    isChatbotBackendEnabled({ VITE_CHATBOT_BACKEND_ENABLED: 'true' }),
    true,
  )
  assert.equal(
    isChatbotBackendEnabled({ VITE_CHATBOT_BACKEND_ENABLED: 'false' }),
    false,
  )
})

test('consulta el backend con POST autenticado y respeta el contrato', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  const llamadas = usarFetch(t, () =>
    Promise.resolve(
      respuestaJson({
        texto: 'Respuesta desde el servidor',
        sugerencias: ['Uno', 'Dos'],
        accion: {
          tipo: 'ruta',
          to: '/especialidades',
          etiqueta: 'Ver especialidades',
        },
      }),
    ),
  )
  let modo = null

  const respuesta = await responderConsulta('  Consulta  ', {
    rol: 'Paciente',
    whatsappDisponible: true,
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  assert.deepEqual(respuesta, {
    texto: 'Respuesta desde el servidor',
    sugerencias: ['Uno', 'Dos'],
    accion: {
      tipo: 'ruta',
      to: '/especialidades',
      etiqueta: 'Ver especialidades',
    },
  })
  assert.equal(modo, 'backend')
  assert.equal(llamadas.length, 1)
  assert.equal(llamadas[0].url, '/api/chatbot/consulta')
  assert.equal(llamadas[0].options.method, 'POST')
  assert.equal(
    llamadas[0].options.headers.get('Content-Type'),
    'application/json',
  )
  assert.equal(
    llamadas[0].options.headers.get('Authorization'),
    'Bearer jwt-de-prueba',
  )
  assert.equal(llamadas[0].options.headers.get('Accept'), 'application/json')
  assert.equal(
    llamadas[0].options.body,
    JSON.stringify({ mensaje: 'consulta' }),
  )
})

test('respuesta 503 cae al fallback local', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  const llamadas = usarFetch(t, () =>
    Promise.resolve(
      respuestaJson(
        { title: 'Servicio no disponible', detail: 'No disponible' },
        503,
      ),
    ),
  )
  let modo = null

  const respuesta = await responderConsulta('horarios', {
    rol: 'Paciente',
    whatsappDisponible: false,
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  assert.equal(modo, 'local')
  assert.equal(llamadas.length, 1)
  assert.match(respuesta.texto, /horarios/i)
  assert.deepEqual(Object.keys(respuesta).sort(), [
    'accion',
    'sugerencias',
    'texto',
  ])
})

test('error de red cae al fallback local', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  const llamadas = usarFetch(t, () => {
    throw new TypeError('fetch failed')
  })
  let modo = null

  const respuesta = await responderConsulta('turnos', {
    rol: 'Paciente',
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  assert.equal(modo, 'local')
  assert.equal(llamadas.length, 1)
  assert.equal(respuesta.accion?.tipo, 'ruta')
  assert.equal(respuesta.accion?.to, '/paciente/turnos/nuevo')
})

test('respuesta 200 inválida cae al fallback local', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  usarFetch(t, () =>
    Promise.resolve(
      respuestaJson({ texto: '   ', sugerencias: [], accion: null }),
    ),
  )
  let modo = null

  const respuesta = await responderConsulta('especialidades', {
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  assert.equal(modo, 'local')
  assert.match(respuesta.texto, /especialidades/i)
})

test('respuesta 429 cae al fallback local sin reintentos automáticos', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  const llamadas = usarFetch(t, () =>
    Promise.resolve(
      respuestaJson(
        { title: 'Demasiadas solicitudes', detail: 'Probá más tarde' },
        429,
        { 'retry-after': '60' },
      ),
    ),
  )
  let modo = null

  const respuesta = await responderConsulta('contacto', {
    whatsappDisponible: true,
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  assert.equal(modo, 'local')
  assert.equal(llamadas.length, 1)
  assert.equal(respuesta.accion?.tipo, 'whatsapp')
})

test('respuesta 401 se propaga y conserva el evento de sesión expirada', async (t) => {
  const eventos = usarVentana(t, 'jwt-vencido')
  usarFetch(t, () =>
    Promise.resolve(
      respuestaJson({ title: 'No autorizado', detail: 'Token vencido' }, 401),
    ),
  )
  let modo = null

  await assert.rejects(
    responderConsulta('horarios', {
      onModo: (nuevoModo) => {
        modo = nuevoModo
      },
    }),
    (error) => error?.status === 401,
  )

  assert.equal(modo, null)
  assert.equal(eventos.length, 1)
  assert.equal(eventos[0].type, SESSION_EXPIRED_EVENT)
})

test('una señal ya abortada no llama al backend', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  const llamadas = usarFetch(t, () => Promise.resolve(respuestaJson({})))
  const controller = new AbortController()
  controller.abort()

  await assert.rejects(
    responderConsulta('horarios', { signal: controller.signal }),
    (error) => error?.name === 'AbortError',
  )

  assert.equal(llamadas.length, 0)
})

test('cancelar durante la solicitud propaga AbortError sin fallback', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  let iniciarSolicitud
  const solicitudIniciada = new Promise((resolve) => {
    iniciarSolicitud = resolve
  })

  usarFetch(t, (url, options) => {
    iniciarSolicitud()

    return new Promise((resolve, reject) => {
      options.signal.addEventListener(
        'abort',
        () => {
          reject(new DOMException('La consulta fue cancelada.', 'AbortError'))
        },
        { once: true },
      )
    })
  })

  const controller = new AbortController()
  let modo = null
  const promesa = responderConsulta('horarios', {
    signal: controller.signal,
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })
  const rechazo = assert.rejects(
    promesa,
    (error) => error?.name === 'AbortError',
  )

  await solicitudIniciada
  controller.abort()
  await rechazo

  assert.equal(modo, null)
})

test('timeout interno cae al fallback local', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.after(() => {
    t.mock.timers.reset()
  })

  usarFetch(t, (url, options) =>
    new Promise((resolve, reject) => {
      options.signal.addEventListener(
        'abort',
        () => {
          reject(new DOMException('La consulta fue cancelada.', 'AbortError'))
        },
        { once: true },
      )
    }),
  )
  let modo = null

  const promesa = responderConsulta('horarios', {
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  await Promise.resolve()
  t.mock.timers.tick(CHATBOT_TIMEOUT_MS)

  const respuesta = await promesa

  assert.equal(modo, 'local')
  assert.match(respuesta.texto, /horarios/i)
})

test('consulta vacía responde localmente sin llamar al backend', async (t) => {
  usarVentana(t, 'jwt-de-prueba')
  const llamadas = usarFetch(t, () => Promise.resolve(respuestaJson({})))
  let modo = null

  const respuesta = await responderConsulta('   ', {
    onModo: (nuevoModo) => {
      modo = nuevoModo
    },
  })

  assert.equal(llamadas.length, 0)
  assert.equal(modo, 'local')
  assert.match(respuesta.texto, /Hola/i)
  assert.deepEqual(respuesta.sugerencias.length > 0, true)
  assert.equal(respuesta.accion, null)
})

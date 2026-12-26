import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  getAtajosIniciales,
  getMensajeBienvenida,
} from '../../data/chatbotFaqs.js'
import { isAbortError } from '../../services/api.js'
import { responderConsulta } from '../../services/chatbotService.js'

function crearMensajeBienvenida(whatsappDisponible) {
  const opciones = { whatsappDisponible }

  return {
    id: 'bienvenida',
    autor: 'bot',
    texto: getMensajeBienvenida(opciones),
    sugerencias: getAtajosIniciales(opciones),
    accion: null,
  }
}

function IconoChat() {
  return (
    <svg
      className="hospital-widget-button-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 11.6a8.4 8.4 0 0 1-12.3 7.5L4 21l1.7-4.4A8.4 8.4 0 1 1 21 11.6z" />
      <path d="M8.5 11.6h.01M12 11.6h.01M15.5 11.6h.01" strokeWidth="2.4" />
    </svg>
  )
}

export default function ChatbotWidget({ rol, whatsapp }) {
  const whatsappDisponible = Boolean(whatsapp)
  const panelId = useId()
  const tituloId = useId()
  const inputId = useId()
  const widgetRef = useRef(null)
  const triggerRef = useRef(null)
  const inputRef = useRef(null)
  const contadorIdRef = useRef(0)
  const solicitudRef = useRef(0)
  const enviandoRef = useRef(false)
  const abortRef = useRef(null)
  const [abierto, setAbierto] = useState(false)
  const [mensajes, setMensajes] = useState(() => [
    crearMensajeBienvenida(whatsappDisponible),
  ])
  const [consulta, setConsulta] = useState('')
  const [ultimaConsulta, setUltimaConsulta] = useState('')
  const [cargando, setCargando] = useState(false)
  const [error, setError] = useState('')
  const [modo, setModo] = useState('local')

  useEffect(() => {
    if (!abierto) {
      return undefined
    }

    inputRef.current?.focus()

    function handleKeyDown(event) {
      if (event.key !== 'Escape' || event.defaultPrevented) {
        return
      }

      const widget = widgetRef.current
      if (!widget || !widget.contains(document.activeElement)) {
        return
      }

      event.preventDefault()
      setAbierto(false)
      triggerRef.current?.focus()
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [abierto])

  useEffect(() => {
    return () => {
      solicitudRef.current += 1
      abortRef.current?.abort()
      abortRef.current = null
    }
  }, [])

  function crearIdMensaje(prefijo) {
    contadorIdRef.current += 1
    return `${prefijo}-${contadorIdRef.current}`
  }

  async function enviarConsulta(texto, { esReintento = false } = {}) {
    const textoLimpio = texto.trim()

    if (!textoLimpio || enviandoRef.current) {
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    const solicitudId = solicitudRef.current + 1
    solicitudRef.current = solicitudId
    enviandoRef.current = true
    setUltimaConsulta(textoLimpio)
    setError('')
    setCargando(true)

    if (!esReintento) {
      setConsulta('')
      setMensajes((actuales) => [
        ...actuales,
        {
          id: crearIdMensaje('usuario'),
          autor: 'usuario',
          texto: textoLimpio,
          sugerencias: [],
          accion: null,
        },
      ])
    }

    try {
      let modoRespuesta = null
      const respuesta = await responderConsulta(textoLimpio, {
        rol,
        whatsappDisponible,
        signal: controller.signal,
        onModo: (nuevoModo) => {
          modoRespuesta = nuevoModo
        },
      })

      if (solicitudId !== solicitudRef.current) {
        return
      }

      if (modoRespuesta === 'backend' || modoRespuesta === 'local') {
        setModo(modoRespuesta)
      }

      setMensajes((actuales) => [
        ...actuales,
        {
          id: crearIdMensaje('bot'),
          autor: 'bot',
          texto: respuesta.texto,
          sugerencias: respuesta.sugerencias ?? [],
          accion: respuesta.accion ?? null,
        },
      ])
    } catch (errorSolicitud) {
      if (
        solicitudId !== solicitudRef.current ||
        isAbortError(errorSolicitud) ||
        controller.signal.aborted
      ) {
        return
      }

      setError('No se pudo obtener la respuesta. Intentá nuevamente.')
    } finally {
      if (solicitudId === solicitudRef.current) {
        enviandoRef.current = false
        setCargando(false)
      }

      if (abortRef.current === controller) {
        abortRef.current = null
      }
    }
  }

  function handleReintento() {
    if (!ultimaConsulta || cargando) {
      return
    }

    enviarConsulta(ultimaConsulta, { esReintento: true })
  }

  function handleSubmit(event) {
    event.preventDefault()
    enviarConsulta(consulta)
  }

  function handleSugerencia(sugerencia) {
    if (!cargando) {
      enviarConsulta(sugerencia)
    }
  }

  function renderAccion(accion) {
    if (!accion) {
      return null
    }

    if (accion.tipo === 'whatsapp' && whatsapp) {
      return (
        <a
          className="chatbot-action chatbot-action--whatsapp"
          href={whatsapp.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Abrir WhatsApp del hospital en una pestaña nueva"
        >
          Abrir WhatsApp
        </a>
      )
    }

    if (accion.tipo === 'ruta') {
      return (
        <Link
          className="chatbot-action"
          to={accion.to}
          onClick={() => setAbierto(false)}
        >
          {accion.etiqueta}
        </Link>
      )
    }

    return null
  }

  const ultimoMensaje = mensajes[mensajes.length - 1]
  const mostrarSugerenciasUltimo =
    ultimoMensaje?.autor === 'bot' && !cargando

  return (
    <div className="chatbot-widget" ref={widgetRef}>
      <section
        id={panelId}
        className="chatbot-panel"
        role="dialog"
        aria-modal="false"
        aria-labelledby={tituloId}
        hidden={!abierto}
      >
        <header className="chatbot-panel-header">
          <div>
            <div className="chatbot-panel-title-row">
              <h2 className="chatbot-panel-title" id={tituloId}>
                Asistente virtual
              </h2>
              <span
                className={`chatbot-mode chatbot-mode--${modo}`}
                role="status"
                aria-live="polite"
              >
                {modo === 'backend' ? 'Servidor' : 'FAQs locales'}
              </span>
            </div>
            <p className="chatbot-panel-subtitle">
              Consultas frecuentes del hospital
            </p>
          </div>
          <button
            type="button"
            className="chatbot-panel-close"
            aria-label="Cerrar asistente virtual"
            onClick={() => {
              setAbierto(false)
              triggerRef.current?.focus()
            }}
          >
            Cerrar
          </button>
        </header>

        <div
          className="chatbot-messages"
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          aria-busy={cargando}
        >
          {mensajes.map((mensaje, indice) => {
            const esUltimo = indice === mensajes.length - 1

            return (
              <div
                key={mensaje.id}
                className={`chatbot-message chatbot-message--${mensaje.autor}`}
              >
                <p className="chatbot-message-text">{mensaje.texto}</p>
                {renderAccion(mensaje.accion)}
                {esUltimo &&
                  mostrarSugerenciasUltimo &&
                  mensaje.sugerencias.length > 0 && (
                    <div
                      className="chatbot-suggestions"
                      role="group"
                      aria-label="Consultas sugeridas"
                    >
                      {mensaje.sugerencias.map((sugerencia) => (
                        <button
                          key={sugerencia}
                          type="button"
                          className="chatbot-suggestion"
                          onClick={() => handleSugerencia(sugerencia)}
                        >
                          {sugerencia}
                        </button>
                      ))}
                    </div>
                  )}
              </div>
            )
          })}

          {cargando && (
            <p className="chatbot-status" role="status">
              Buscando respuesta...
            </p>
          )}
        </div>

        {error && (
          <div className="chatbot-error" role="alert">
            <p className="chatbot-error-text">{error}</p>
            {ultimaConsulta && (
              <button
                type="button"
                className="chatbot-retry"
                onClick={handleReintento}
                disabled={cargando}
              >
                Reintentar
              </button>
            )}
          </div>
        )}

        <form className="chatbot-form" onSubmit={handleSubmit}>
          <label className="sr-only" htmlFor={inputId}>
            Escribí tu consulta
          </label>
          <input
            ref={inputRef}
            id={inputId}
            className="chatbot-input"
            type="text"
            name="consulta"
            value={consulta}
            onChange={(event) => setConsulta(event.target.value)}
            placeholder="Escribí tu consulta..."
            autoComplete="off"
            maxLength={300}
          />
          <button
            type="submit"
            className="chatbot-submit"
            disabled={!consulta.trim() || cargando}
          >
            Enviar
          </button>
        </form>
      </section>

      <button
        ref={triggerRef}
        type="button"
        className="hospital-widget-button hospital-widget-button--chatbot"
        aria-label={
          abierto ? 'Cerrar Chatbot del hospital' : 'Abrir Chatbot del hospital'
        }
        aria-expanded={abierto}
        aria-controls={panelId}
        onClick={() => setAbierto((actual) => !actual)}
      >
        <IconoChat />
        <span className="sr-only">Chatbot</span>
      </button>
    </div>
  )
}

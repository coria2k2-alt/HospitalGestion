import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import AtencionesTabla from '../../components/atenciones/AtencionesTabla.jsx'
import CrearAtencionModal from '../../components/atenciones/CrearAtencionModal.jsx'
import TurnosMedicoTabla from '../../components/atenciones/TurnosMedicoTabla.jsx'
import CancelarTurnoModal from '../../components/turnos/CancelarTurnoModal.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useCancelarTurno } from '../../hooks/useCancelarTurno.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import { useRefrescoManual } from '../../hooks/useRefrescoManual.js'
import {
  ESTADO_TURNO,
  crearAtencion,
  listarAtencionesPorMedico,
} from '../../services/atencionesService.js'
import {
  cambiarEstadoTurno,
  formatHoraLocal,
  obtenerTurnosPorMedico,
} from '../../services/turnosService.js'

export default function MedicoAtenciones() {
  const navigate = useNavigate()
  const { perfil, cargando: cargandoPerfil, error: errorPerfil, recargar } =
    usePerfil()
  const [turnos, setTurnos] = useState([])
  const [atenciones, setAtenciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [errorRefresco, setErrorRefresco] = useState('')
  const [accionError, setAccionError] = useState('')
  const [exito, setExito] = useState('')
  const [procesandoId, setProcesandoId] = useState(null)
  const [turnoSeleccionado, setTurnoSeleccionado] = useState(null)
  const [creandoAtencion, setCreandoAtencion] = useState(false)
  const [modalError, setModalError] = useState('')
  const haCargadoRef = useRef(false)

  const {
    recarga,
    actualizando,
    ultimaActualizacion,
    solicitar: solicitarRefresco,
    finalizar: finalizarRefresco,
  } = useRefrescoManual()

  const atencionesPorTurno = useMemo(() => {
    return atenciones.reduce((mapa, atencion) => {
      mapa.set(atencion.turnoId, atencion)
      return mapa
    }, new Map())
  }, [atenciones])

  useEffect(() => {
    if (!perfil?.medicoId) {
      return undefined
    }

    const controller = new AbortController()
    const medicoId = perfil.medicoId

    async function cargarAgenda() {
      if (!haCargadoRef.current) {
        setCargando(true)
      }

      try {
        const [turnosData, atencionesData] = await Promise.all([
          obtenerTurnosPorMedico(medicoId, {
            signal: controller.signal,
          }),
          listarAtencionesPorMedico(medicoId, {
            signal: controller.signal,
          }),
        ])

        if (controller.signal.aborted) {
          return
        }

        setTurnos(Array.isArray(turnosData) ? turnosData : [])
        setAtenciones(Array.isArray(atencionesData) ? atencionesData : [])
        setError('')
        setErrorRefresco('')
        haCargadoRef.current = true
        finalizarRefresco(true)
      } catch (requestError) {
        if (
          requestError?.name === 'AbortError' ||
          controller.signal.aborted
        ) {
          return
        }

        if (!haCargadoRef.current) {
          setTurnos([])
          setAtenciones([])
          setError(
            requestError?.message ||
              'No se pudieron cargar tus turnos y atenciones.',
          )
        } else {
          setErrorRefresco(
            requestError?.message ||
              'No se pudieron actualizar tus turnos y atenciones.',
          )
        }

        finalizarRefresco(false)
      } finally {
        if (!controller.signal.aborted) {
          setCargando(false)
        }
      }
    }

    cargarAgenda()

    return () => {
      controller.abort()
    }
  }, [perfil?.medicoId, recarga, finalizarRefresco])

  const handleActualizar = () => {
    setError('')
    setErrorRefresco('')

    if (!haCargadoRef.current) {
      setCargando(true)
    }

    solicitarRefresco()
  }

  const actualizarEstado = async (turno, nuevoEstado, mensaje) => {
    setProcesandoId(turno.id)
    setAccionError('')
    setErrorRefresco('')
    setExito('')

    try {
      await cambiarEstadoTurno(turno.id, { estado: nuevoEstado })
      setExito(mensaje)
      solicitarRefresco()
    } catch (requestError) {
      setAccionError(
        requestError?.message ||
          'No se pudo actualizar el estado del turno.',
      )
    } finally {
      setProcesandoId(null)
    }
  }

  const {
    turno: turnoACancelar,
    cargando: cancelando,
    error: errorCancelacion,
    abrir: abrirCancelar,
    cerrar: cerrarCancelar,
    confirmar: confirmarCancelacion,
  } = useCancelarTurno({
    onCancelado: (actualizado) => {
      setTurnos((actuales) =>
        actuales.map((turno) =>
          turno.id === actualizado.id ? actualizado : turno,
        ),
      )
      setExito('El turno fue cancelado con éxito.')
    },
    onRecargar: () => solicitarRefresco(),
  })

  const handleAbrirCancelar = (turno) => {
    setAccionError('')
    setExito('')
    abrirCancelar(turno)
  }

  const handleConfirmar = (turno) => {
    actualizarEstado(
      turno,
      ESTADO_TURNO.CONFIRMADO,
      'El turno quedó confirmado.',
    )
  }

  const handleAtender = (turno) => {
    actualizarEstado(
      turno,
      ESTADO_TURNO.ATENDIDO,
      'El turno quedó marcado como atendido.',
    )
  }

  const handleRegistrarAtencion = (turno) => {
    setModalError('')
    setTurnoSeleccionado(turno)
  }

  const handleCrearAtencion = async (datos) => {
    setCreandoAtencion(true)
    setModalError('')

    try {
      const creada = await crearAtencion(datos)
      setTurnoSeleccionado(null)
      navigate(`/medico/atenciones/${creada.id}`)
    } catch (requestError) {
      setModalError(
        requestError?.message ||
          'No se pudo registrar la atención médica.',
      )
    } finally {
      setCreandoAtencion(false)
    }
  }

  const handleVerAtencion = (atencion) => {
    navigate(`/medico/atenciones/${atencion.id}`)
  }

  if (cargandoPerfil) {
    return <LoadingState mensaje="Cargando tu ficha profesional..." />
  }

  if (errorPerfil) {
    return (
      <section className="page">
        <Alert variant="error" title="No se pudo cargar tu perfil">
          {errorPerfil}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargar}
          >
            Reintentar
          </button>
        </Alert>
      </section>
    )
  }

  if (!perfil?.medicoId) {
    return (
      <section className="page">
        <Alert variant="warning">
          No se encontró un perfil de médico asociado a esta cuenta.
        </Alert>
        <Link className="perfil-link" to="/medico">
          Volver al inicio
        </Link>
      </section>
    )
  }

  return (
    <section className="page">
      <header className="page-header page-header--row">
        <div>
          <p className="page-eyebrow">Panel médico</p>
          <h1>Atenciones</h1>
          <p className="page-subtitle">
            Gestioná tus turnos y registrá la atención clínica de tus pacientes.
          </p>
        </div>
        <div className="turnos-page-actions">
          <button
            type="button"
            className="perfil-button"
            onClick={handleActualizar}
            disabled={actualizando}
          >
            {actualizando ? 'Actualizando...' : 'Actualizar'}
          </button>
        </div>
      </header>

      <Link className="perfil-link" to="/medico">
        Volver al inicio
      </Link>

      <p
        className="turnos-refresh-status"
        role="status"
        aria-live="polite"
      >
        {actualizando
          ? 'Actualizando turnos y atenciones...'
          : ultimaActualizacion
            ? `Última actualización: ${formatHoraLocal(ultimaActualizacion.toISOString())}`
            : ''}
      </p>

      {exito && <Alert variant="success">{exito}</Alert>}
      {accionError && <Alert variant="error">{accionError}</Alert>}

      {errorRefresco && !cargando && !error && (
        <Alert variant="warning" title="No se pudieron actualizar los datos">
          {errorRefresco}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={handleActualizar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {cargando && <LoadingState mensaje="Cargando turnos y atenciones..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar los datos">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={handleActualizar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && !error && (
        <>
          <section className="clinica-section" aria-busy={actualizando}>
            <div className="clinica-section-header">
              <h2>Mis turnos</h2>
              <p className="clinica-muted">
                Confirmá el turno y marcalo como atendido para habilitar el
                registro de la atención.
              </p>
            </div>

            <TurnosMedicoTabla
              turnos={turnos}
              atencionesPorTurno={atencionesPorTurno}
              onConfirmar={handleConfirmar}
              onAtender={handleAtender}
              onCancelar={handleAbrirCancelar}
              onRegistrarAtencion={handleRegistrarAtencion}
              onVerAtencion={handleVerAtencion}
              onActualizar={handleActualizar}
              actualizando={actualizando}
              procesandoId={procesandoId}
            />
          </section>

          <section className="clinica-section" aria-busy={actualizando}>
            <div className="clinica-section-header">
              <h2>Atenciones registradas</h2>
              <p className="clinica-muted">
                Historial de atenciones creadas desde tus turnos.
              </p>
            </div>

            <AtencionesTabla
              atenciones={atenciones}
              onVerAtencion={handleVerAtencion}
            />
          </section>
        </>
      )}

      {turnoSeleccionado && (
        <CrearAtencionModal
          turno={turnoSeleccionado}
          onClose={() => setTurnoSeleccionado(null)}
          onConfirm={handleCrearAtencion}
          cargando={creandoAtencion}
          error={modalError}
        />
      )}

      {turnoACancelar && (
        <CancelarTurnoModal
          turno={turnoACancelar}
          isOpen
          mostrarPaciente
          onClose={cerrarCancelar}
          onConfirm={confirmarCancelacion}
          cargando={cancelando}
          error={errorCancelacion?.mensaje ?? null}
          errorVariant={errorCancelacion?.status === 409 ? 'warning' : 'error'}
        />
      )}
    </section>
  )
}

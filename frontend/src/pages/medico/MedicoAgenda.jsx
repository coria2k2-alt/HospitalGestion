import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import DisponibilidadModal from '../../components/admin/DisponibilidadModal.jsx'
import AgendaFranjasTabla from '../../components/agenda/AgendaFranjasTabla.jsx'
import AgendaTurnosTabla from '../../components/agenda/AgendaTurnosTabla.jsx'
import {
  fechaLocalAIsoUtc,
  getRangoSemanaActual,
  rangoFechasInvalido,
} from '../../components/agenda/agendaFechas.js'
import CancelarTurnoModal from '../../components/turnos/CancelarTurnoModal.jsx'
import Alert from '../../components/ui/Alert.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useCancelarTurno } from '../../hooks/useCancelarTurno.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import { useRefrescoManual } from '../../hooks/useRefrescoManual.js'
import {
  DIAS_SEMANA,
  actualizarDisponibilidad,
  cambiarEstadoDisponibilidad,
  crearDisponibilidad,
  getNombreDia,
  normalizarDisponibilidad,
  obtenerDisponibilidadesPorMedico,
} from '../../services/disponibilidadesService.js'
import {
  normalizarEspecialidad,
  obtenerEspecialidades,
} from '../../services/especialidadesService.js'
import { getNombreCompleto } from '../../services/perfilService.js'
import {
  ESTADO_TURNO,
  ESTADOS_TURNO_INFO,
  cambiarEstadoTurno,
  formatHoraLocal,
  normalizarEstadoTurno,
  obtenerTurnosPorMedico,
} from '../../services/turnosService.js'

const RANGO_SEMANA_INICIAL = getRangoSemanaActual()

export default function MedicoAgenda() {
  const {
    perfil,
    cargando: cargandoPerfil,
    error: errorPerfil,
    recargar: recargarPerfil,
  } = usePerfil()
  const {
    recarga,
    actualizando,
    ultimaActualizacion,
    solicitar: solicitarRefresco,
    finalizar: finalizarRefresco,
  } = useRefrescoManual()

  const [disponibilidades, setDisponibilidades] = useState([])
  const [cargandoAgenda, setCargandoAgenda] = useState(true)
  const [errorAgenda, setErrorAgenda] = useState('')
  const [turnos, setTurnos] = useState([])
  const [cargandoTurnos, setCargandoTurnos] = useState(true)
  const [errorTurnos, setErrorTurnos] = useState('')
  const [especialidades, setEspecialidades] = useState([])
  const [cargandoEspecialidades, setCargandoEspecialidades] = useState(true)
  const [errorEspecialidades, setErrorEspecialidades] = useState('')
  const [recargaEspecialidades, setRecargaEspecialidades] = useState(0)

  const [desde, setDesde] = useState(RANGO_SEMANA_INICIAL.desde)
  const [hasta, setHasta] = useState(RANGO_SEMANA_INICIAL.hasta)
  const [estadoTurnoFiltro, setEstadoTurnoFiltro] = useState('')
  const [diaFiltro, setDiaFiltro] = useState('')
  const [estadoFranjaFiltro, setEstadoFranjaFiltro] = useState('')

  const [exito, setExito] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [procesandoId, setProcesandoId] = useState(null)
  const [cambiandoId, setCambiandoId] = useState(null)
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)

  const medicoId = perfil?.medicoId ?? null
  const rangoInvalido = rangoFechasInvalido(desde, hasta)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarEspecialidades() {
      setCargandoEspecialidades(true)
      setErrorEspecialidades('')

      try {
        const data = await obtenerEspecialidades({
          soloActivas: true,
          signal: controller.signal,
        })

        if (controller.signal.aborted) {
          return
        }

        const lista = (Array.isArray(data) ? data : [])
          .map(normalizarEspecialidad)
          .filter(
            (especialidad) =>
              especialidad.id !== null && especialidad.activa,
          )
        setEspecialidades(lista)
      } catch (requestError) {
        if (
          requestError?.name === 'AbortError' ||
          controller.signal.aborted
        ) {
          return
        }

        setEspecialidades([])
        setErrorEspecialidades(
          requestError?.message ||
            'No se pudieron cargar las especialidades activas.',
        )
      } finally {
        if (!controller.signal.aborted) {
          setCargandoEspecialidades(false)
        }
      }
    }

    cargarEspecialidades()

    return () => {
      controller.abort()
    }
  }, [recargaEspecialidades])

  useEffect(() => {
    if (!medicoId) {
      return undefined
    }

    if (rangoInvalido) {
      finalizarRefresco(false)
      return undefined
    }

    const controller = new AbortController()

    async function cargarAgenda() {
      setCargandoAgenda(true)
      setCargandoTurnos(true)
      setErrorAgenda('')
      setErrorTurnos('')

      try {
        const [agendaResultado, turnosResultado] = await Promise.allSettled([
          obtenerDisponibilidadesPorMedico(medicoId, {
            signal: controller.signal,
          }),
          obtenerTurnosPorMedico(medicoId, {
            desde: fechaLocalAIsoUtc(desde) ?? undefined,
            hasta: fechaLocalAIsoUtc(hasta, true) ?? undefined,
            signal: controller.signal,
          }),
        ])

        if (controller.signal.aborted) {
          return
        }

        let huboExito = true

        if (agendaResultado.status === 'fulfilled') {
          const lista = (Array.isArray(agendaResultado.value)
            ? agendaResultado.value
            : []
          )
            .map(normalizarDisponibilidad)
            .filter(Boolean)
            .sort(
              (a, b) =>
                (a.dia ?? 8) - (b.dia ?? 8) ||
                a.horaInicio.localeCompare(b.horaInicio) ||
                a.id - b.id,
            )
          setDisponibilidades(lista)
        } else {
          if (agendaResultado.reason?.name === 'AbortError') {
            return
          }

          setDisponibilidades([])
          setErrorAgenda(
            agendaResultado.reason?.message ||
              'No se pudo cargar tu disponibilidad horaria.',
          )
          huboExito = false
        }

        if (turnosResultado.status === 'fulfilled') {
          const lista = (Array.isArray(turnosResultado.value)
            ? turnosResultado.value
            : []
          ).sort(
            (a, b) =>
              new Date(a.fechaHoraInicio).getTime() -
              new Date(b.fechaHoraInicio).getTime(),
          )
          setTurnos(lista)
        } else {
          if (turnosResultado.reason?.name === 'AbortError') {
            return
          }

          setTurnos([])
          setErrorTurnos(
            turnosResultado.reason?.message ||
              'No se pudieron cargar tus turnos asignados.',
          )
          huboExito = false
        }

        finalizarRefresco(huboExito)
      } finally {
        if (!controller.signal.aborted) {
          setCargandoAgenda(false)
          setCargandoTurnos(false)
        }
      }
    }

    cargarAgenda()

    return () => {
      controller.abort()
    }
  }, [medicoId, desde, hasta, recarga, rangoInvalido, finalizarRefresco])

  const visiblesFranjas = useMemo(
    () =>
      disponibilidades.filter((disponibilidad) => {
        if (diaFiltro && disponibilidad.dia !== Number(diaFiltro)) {
          return false
        }

        if (estadoFranjaFiltro === 'activas' && !disponibilidad.activa) {
          return false
        }

        if (estadoFranjaFiltro === 'inactivas' && disponibilidad.activa) {
          return false
        }

        return true
      }),
    [disponibilidades, diaFiltro, estadoFranjaFiltro],
  )

  const turnosVisibles = useMemo(
    () =>
      turnos.filter(
        (turno) =>
          !estadoTurnoFiltro ||
          normalizarEstadoTurno(turno.estado) === estadoTurnoFiltro,
      ),
    [turnos, estadoTurnoFiltro],
  )

  const cargandoAgendaVisible = cargandoAgenda && !rangoInvalido
  const cargandoTurnosVisible = cargandoTurnos && !rangoInvalido
  const errorTurnosEfectivo = rangoInvalido
    ? 'La fecha "Desde" no puede ser posterior a la fecha "Hasta".'
    : errorTurnos
  const turnosEnRango = rangoInvalido ? [] : turnos
  const turnosVisiblesEfectivos = rangoInvalido ? [] : turnosVisibles

  const puedeGestionarFranjas =
    !cargandoEspecialidades &&
    !errorEspecialidades &&
    especialidades.length > 0

  const especialidadPrincipalInactiva =
    Boolean(perfil?.especialidadId) &&
    !cargandoEspecialidades &&
    !errorEspecialidades &&
    !especialidades.some(
      (especialidad) =>
        Number(especialidad.id) === Number(perfil.especialidadId),
    )

  const {
    turno: turnoACancelar,
    cargando: cancelando,
    error: errorCancelacion,
    abrir: abrirCancelar,
    cerrar: cerrarCancelar,
    confirmar: confirmarCancelacion,
  } = useCancelarTurno({
    onCancelado: (actualizado) => {
      if (actualizado?.id) {
        setTurnos((actuales) =>
          actuales.map((turno) =>
            turno.id === actualizado.id ? actualizado : turno,
          ),
        )
      } else {
        solicitarRefresco()
      }
      setExito('El turno fue cancelado con éxito.')
    },
    onRecargar: () => solicitarRefresco(),
  })

  function handleActualizar() {
    setExito('')
    setErrorAccion('')
    solicitarRefresco()
  }

  function handleRestablecerSemana() {
    const rango = getRangoSemanaActual()
    setDesde(rango.desde)
    setHasta(rango.hasta)
  }

  function abrirNueva() {
    if (!puedeGestionarFranjas) {
      return
    }

    setEditando(null)
    setExito('')
    setErrorAccion('')
    setModalAbierto(true)
  }

  function abrirEditar(disponibilidad) {
    if (!puedeGestionarFranjas) {
      return
    }

    setEditando(disponibilidad)
    setExito('')
    setErrorAccion('')
    setModalAbierto(true)
  }

  function cerrarModal() {
    setModalAbierto(false)
    setEditando(null)
  }

  async function handleGuardar(payload) {
    if (editando) {
      await actualizarDisponibilidad(editando.id, payload)
      setExito('Franja horaria actualizada correctamente.')
    } else {
      await crearDisponibilidad({
        ...payload,
        medicoId: Number(medicoId),
      })
      setExito('Franja horaria creada correctamente.')
    }

    setModalAbierto(false)
    setEditando(null)
    solicitarRefresco()
  }

  async function handleCambiarEstado(disponibilidad) {
    setCambiandoId(disponibilidad.id)
    setErrorAccion('')
    setExito('')

    try {
      await cambiarEstadoDisponibilidad(
        disponibilidad.id,
        !disponibilidad.activa,
      )
      setExito(
        `Franja del ${getNombreDia(disponibilidad.dia)} (${disponibilidad.horaInicio} a ${disponibilidad.horaFin}) ${
          disponibilidad.activa ? 'desactivada' : 'activada'
        } correctamente.`,
      )
      solicitarRefresco()
    } catch (requestError) {
      setErrorAccion(
        requestError?.message ||
          'No se pudo cambiar el estado de la franja horaria.',
      )
    } finally {
      setCambiandoId(null)
    }
  }

  async function actualizarEstado(turno, nuevoEstado, mensaje) {
    setProcesandoId(turno.id)
    setErrorAccion('')
    setExito('')

    try {
      const actualizado = await cambiarEstadoTurno(turno.id, {
        estado: nuevoEstado,
      })

      if (actualizado?.id) {
        setTurnos((actuales) =>
          actuales.map((item) =>
            item.id === actualizado.id ? actualizado : item,
          ),
        )
      } else {
        solicitarRefresco()
      }

      setExito(mensaje)
    } catch (requestError) {
      setErrorAccion(
        requestError?.message ||
          'No se pudo actualizar el estado del turno.',
      )

      if ([400, 404, 409].includes(requestError?.status)) {
        solicitarRefresco()
      }
    } finally {
      setProcesandoId(null)
    }
  }

  function handleConfirmar(turno) {
    actualizarEstado(
      turno,
      ESTADO_TURNO.CONFIRMADO,
      'El turno quedó confirmado.',
    )
  }

  function handleAtender(turno) {
    actualizarEstado(
      turno,
      ESTADO_TURNO.ATENDIDO,
      'El turno quedó marcado como atendido.',
    )
  }

  function handleAusente(turno) {
    actualizarEstado(
      turno,
      ESTADO_TURNO.AUSENTE,
      'El turno quedó marcado como ausente.',
    )
  }

  function handleAbrirCancelar(turno) {
    setErrorAccion('')
    setExito('')
    abrirCancelar(turno)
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
            onClick={recargarPerfil}
          >
            Reintentar
          </button>
        </Alert>
      </section>
    )
  }

  if (!medicoId) {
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
          <h1>Agenda</h1>
          <p className="page-subtitle">
            Consultá tus turnos asignados y gestioná tus franjas horarias.
          </p>
        </div>

        <div className="turnos-page-actions">
          <Link
            className="perfil-button perfil-button--ghost"
            to="/medico/atenciones"
          >
            Ir a atenciones
          </Link>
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
          ? 'Actualizando agenda y turnos...'
          : ultimaActualizacion
            ? `Última actualización: ${formatHoraLocal(ultimaActualizacion.toISOString())}`
            : ''}
      </p>

      <article className="page-card agenda-resumen">
        <div>
          <p className="page-eyebrow">Ficha de agenda</p>
          <h2>{getNombreCompleto(perfil) || 'Médico'}</h2>
        </div>
        <div className="perfil-summary">
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Especialidad principal</span>
            <span className="perfil-summary-value">
              {perfil.especialidadNombre || 'Sin asignar'}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Matrícula</span>
            <span className="perfil-summary-value">
              {perfil.matricula || 'Sin registrar'}
            </span>
          </div>
          <div className="perfil-summary-item">
            <span className="perfil-summary-label">Turnos en el rango</span>
            <span className="perfil-summary-value">
              {cargandoTurnosVisible || rangoInvalido ? '—' : turnos.length}
            </span>
          </div>
        </div>
      </article>

      {!perfil.especialidadId && (
        <Alert variant="warning" title="Sin especialidad principal asignada">
          Tu cuenta no tiene una especialidad principal asignada. Podés
          consultar tu agenda y elegir una especialidad activa al crear una
          franja.
        </Alert>
      )}

      {especialidadPrincipalInactiva && (
        <Alert variant="warning" title="Especialidad principal inactiva">
          Tu especialidad principal no está activa. Al crear una franja tenés
          que elegir una especialidad activa.
        </Alert>
      )}

      {exito && (
        <Alert variant="success" title="Operación completada">
          {exito}
        </Alert>
      )}

      {errorAccion && (
        <Alert variant="error" title="No se pudo completar la operación">
          {errorAccion}
        </Alert>
      )}

      <section className="clinica-section" aria-labelledby="agenda-franjas">
        <div className="clinica-section-header">
          <div>
            <h2 id="agenda-franjas">Franjas horarias</h2>
            <p className="clinica-muted">
              Definí tu disponibilidad semanal por especialidad.
            </p>
          </div>
          <button
            type="button"
            className="perfil-button perfil-button--primary"
            onClick={abrirNueva}
            disabled={!puedeGestionarFranjas}
            title={
              puedeGestionarFranjas
                ? 'Agregar una franja horaria'
                : 'Necesitás al menos una especialidad activa disponible'
            }
          >
            Nueva franja
          </button>
        </div>

        <Alert variant="info">
          Editar o desactivar una franja no cancela los turnos ya reservados:
          los turnos existentes se conservan.
        </Alert>

        {cargandoEspecialidades && (
          <LoadingState mensaje="Cargando especialidades activas..." />
        )}

        {!cargandoEspecialidades && errorEspecialidades && (
          <Alert variant="error" title="No se pudieron cargar las especialidades">
            {errorEspecialidades}{' '}
            <button
              type="button"
              className="perfil-link-button"
              onClick={() =>
                setRecargaEspecialidades((actual) => actual + 1)
              }
            >
              Reintentar
            </button>
          </Alert>
        )}

        {!cargandoEspecialidades &&
          !errorEspecialidades &&
          especialidades.length === 0 && (
            <Alert variant="warning" title="Sin especialidades activas">
              Activá al menos una especialidad para poder crear franjas
              horarias.
            </Alert>
          )}

        <div className="agenda-toolbar">
          <div className="agenda-filtros">
            <div className="clinica-field">
              <label htmlFor="agenda-franjas-filtro-dia">Día</label>
              <select
                id="agenda-franjas-filtro-dia"
                value={diaFiltro}
                onChange={(event) => setDiaFiltro(event.target.value)}
              >
                <option value="">Todos los días</option>
                {DIAS_SEMANA.map((dia) => (
                  <option key={dia.id} value={dia.id}>
                    {dia.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="clinica-field">
              <label htmlFor="agenda-franjas-filtro-estado">Estado</label>
              <select
                id="agenda-franjas-filtro-estado"
                value={estadoFranjaFiltro}
                onChange={(event) =>
                  setEstadoFranjaFiltro(event.target.value)
                }
              >
                <option value="">Todas las franjas</option>
                <option value="activas">Solo activas</option>
                <option value="inactivas">Solo inactivas</option>
              </select>
            </div>
          </div>

          <span className="agenda-contador" aria-live="polite">
            {visiblesFranjas.length} de {disponibilidades.length} franjas
          </span>
        </div>

        {cargandoAgendaVisible && (
          <LoadingState mensaje="Cargando tus franjas horarias..." />
        )}

        {!cargandoAgendaVisible && errorAgenda && (
          <Alert variant="error" title="No se pudo cargar la agenda">
            {errorAgenda}{' '}
            <button
              type="button"
              className="perfil-link-button"
              onClick={handleActualizar}
            >
              Reintentar
            </button>
          </Alert>
        )}

        {!cargandoAgendaVisible &&
          !errorAgenda &&
          disponibilidades.length === 0 && (
            <EmptyState
              titulo="Todavía no tenés franjas cargadas"
              descripcion="Creá tu primera franja horaria para habilitar la reserva de turnos."
              accion={
                <button
                  type="button"
                  className="perfil-button perfil-button--primary"
                  onClick={abrirNueva}
                  disabled={!puedeGestionarFranjas}
                >
                  Nueva franja
                </button>
              }
            />
          )}

        {!cargandoAgendaVisible &&
          !errorAgenda &&
          disponibilidades.length > 0 &&
          visiblesFranjas.length === 0 && (
            <EmptyState
              titulo="Sin resultados"
              descripcion="No hay franjas que coincidan con los filtros seleccionados."
            />
          )}

        {!cargandoAgendaVisible &&
          !errorAgenda &&
          visiblesFranjas.length > 0 && (
            <AgendaFranjasTabla
              disponibilidades={visiblesFranjas}
              onEditar={abrirEditar}
              onCambiarEstado={handleCambiarEstado}
              cambiandoId={cambiandoId}
              deshabilitarEdicion={!puedeGestionarFranjas || actualizando}
            />
          )}
      </section>

      <section className="clinica-section" aria-labelledby="agenda-turnos">
        <div className="clinica-section-header">
          <div>
            <h2 id="agenda-turnos">Turnos asignados</h2>
            <p className="clinica-muted">
              Confirmá, marcá como atendido o ausente, o cancelá turnos de tu
              agenda.
            </p>
          </div>
          <Link
            className="perfil-link"
            to="/medico/atenciones"
          >
            Registrar atención en Atenciones
          </Link>
        </div>

        <Alert variant="info">
          El registro clínico de la atención se realiza desde{' '}
          <Link to="/medico/atenciones">Atenciones</Link>.
        </Alert>

        <div className="agenda-toolbar">
          <div className="agenda-filtros">
            <div className="clinica-field">
              <label htmlFor="agenda-turnos-desde">Desde</label>
              <input
                id="agenda-turnos-desde"
                type="date"
                value={desde}
                onChange={(event) => setDesde(event.target.value)}
              />
            </div>

            <div className="clinica-field">
              <label htmlFor="agenda-turnos-hasta">Hasta</label>
              <input
                id="agenda-turnos-hasta"
                type="date"
                value={hasta}
                onChange={(event) => setHasta(event.target.value)}
                aria-invalid={rangoInvalido}
              />
            </div>

            <div className="clinica-field">
              <label htmlFor="agenda-turnos-estado">Estado</label>
              <select
                id="agenda-turnos-estado"
                value={estadoTurnoFiltro}
                onChange={(event) =>
                  setEstadoTurnoFiltro(event.target.value)
                }
              >
                <option value="">Todos los estados</option>
                {ESTADOS_TURNO_INFO.map((estado) => (
                  <option key={estado.id} value={estado.id}>
                    {estado.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="agenda-filtros-acciones">
            <button
              type="button"
              className="perfil-button perfil-button--ghost clinica-button--small"
              onClick={handleRestablecerSemana}
            >
              Semana actual
            </button>
            <span className="agenda-contador" aria-live="polite">
              {turnosVisiblesEfectivos.length} de {turnosEnRango.length} turnos
            </span>
          </div>
        </div>

        {cargandoTurnosVisible && (
          <LoadingState mensaje="Cargando tus turnos asignados..." />
        )}

        {!cargandoTurnosVisible && errorTurnosEfectivo && (
          <Alert variant="error" title="No se pudieron cargar los turnos">
            {errorTurnosEfectivo}{' '}
            {!rangoInvalido && (
              <button
                type="button"
                className="perfil-link-button"
                onClick={handleActualizar}
              >
                Reintentar
              </button>
            )}
          </Alert>
        )}

        {!cargandoTurnosVisible &&
          !errorTurnosEfectivo &&
          turnosEnRango.length === 0 && (
            <EmptyState
              titulo="No tenés turnos en el rango seleccionado"
              descripcion="Probá con otro rango de fechas o actualizá la agenda cuando un paciente reserve un turno."
              accion={
                <button
                  type="button"
                  className="perfil-button"
                  onClick={handleActualizar}
                  disabled={actualizando}
                >
                  {actualizando ? 'Actualizando...' : 'Actualizar'}
                </button>
              }
            />
          )}

        {!cargandoTurnosVisible &&
          !errorTurnosEfectivo &&
          turnosEnRango.length > 0 &&
          turnosVisiblesEfectivos.length === 0 && (
            <EmptyState
              titulo="Sin resultados"
              descripcion="No hay turnos que coincidan con el estado seleccionado."
            />
          )}

        {!cargandoTurnosVisible &&
          !errorTurnosEfectivo &&
          turnosVisiblesEfectivos.length > 0 && (
            <AgendaTurnosTabla
              turnos={turnosVisiblesEfectivos}
              procesandoId={procesandoId}
              actualizando={actualizando}
              onConfirmar={handleConfirmar}
              onAtender={handleAtender}
              onAusente={handleAusente}
              onCancelar={handleAbrirCancelar}
            />
          )}
      </section>

      {modalAbierto && (
        <DisponibilidadModal
          disponibilidad={editando}
          especialidades={especialidades}
          especialidadPorDefectoId={perfil.especialidadId ?? null}
          avisoTurnosReservados={Boolean(editando)}
          onGuardar={handleGuardar}
          onClose={cerrarModal}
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

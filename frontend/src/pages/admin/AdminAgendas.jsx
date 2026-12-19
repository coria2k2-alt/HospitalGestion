import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import DisponibilidadModal from '../../components/admin/DisponibilidadModal.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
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
import {
  normalizarMedicoGestion,
  obtenerMedicosGestion,
} from '../../services/medicosService.js'

function getEstadoBadgeClass(estado) {
  const normalizado = String(estado ?? '').toLowerCase()
  return ['activo', 'inactivo', 'pendiente'].includes(normalizado)
    ? normalizado
    : 'pendiente'
}

export default function AdminAgendas() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [medicos, setMedicos] = useState([])
  const [especialidades, setEspecialidades] = useState([])
  const [cargandoDatos, setCargandoDatos] = useState(true)
  const [errorDatos, setErrorDatos] = useState('')
  const [recargaDatos, setRecargaDatos] = useState(0)
  const [medicoId, setMedicoId] = useState(() => {
    const parametro = Number(searchParams.get('medicoId'))
    return Number.isInteger(parametro) && parametro > 0 ? String(parametro) : ''
  })
  const [disponibilidades, setDisponibilidades] = useState([])
  const [cargandoAgenda, setCargandoAgenda] = useState(true)
  const [errorAgenda, setErrorAgenda] = useState('')
  const [recargaAgenda, setRecargaAgenda] = useState(0)
  const [diaFiltro, setDiaFiltro] = useState('')
  const [estadoFiltro, setEstadoFiltro] = useState('')
  const [exito, setExito] = useState('')
  const [errorAccion, setErrorAccion] = useState('')
  const [modalAbierto, setModalAbierto] = useState(false)
  const [editando, setEditando] = useState(null)
  const [cambiandoId, setCambiandoId] = useState(null)

  useEffect(() => {
    const controller = new AbortController()

    async function cargarDatos() {
      setCargandoDatos(true)
      setErrorDatos('')

      try {
        const [medicosData, especialidadesData] = await Promise.all([
          obtenerMedicosGestion({ signal: controller.signal }),
          obtenerEspecialidades({
            soloActivas: true,
            signal: controller.signal,
          }),
        ])

        if (!controller.signal.aborted) {
          setMedicos(
            (Array.isArray(medicosData) ? medicosData : [])
              .map(normalizarMedicoGestion)
              .filter(Boolean),
          )
          setEspecialidades(
            (Array.isArray(especialidadesData) ? especialidadesData : [])
              .map(normalizarEspecialidad)
              .filter((especialidad) => especialidad.activa),
          )
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setMedicos([])
          setEspecialidades([])
          setErrorDatos(
            requestError?.message ||
              'No se pudieron cargar los médicos y especialidades.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoDatos(false)
        }
      }
    }

    cargarDatos()

    return () => {
      controller.abort()
    }
  }, [recargaDatos])

  const medicoSeleccionado = useMemo(() => {
    if (medicos.length === 0) {
      return null
    }

    const actual = medicos.find((medico) => medico.id === Number(medicoId))
    return actual ?? medicos.find((medico) => medico.activo) ?? medicos[0]
  }, [medicos, medicoId])

  const medicoSeleccionadoId = medicoSeleccionado
    ? String(medicoSeleccionado.id)
    : ''

  useEffect(() => {
    if (!medicoSeleccionadoId) {
      return undefined
    }

    const controller = new AbortController()

    async function cargarAgenda() {
      setCargandoAgenda(true)
      setErrorAgenda('')

      try {
        const data = await obtenerDisponibilidadesPorMedico(
          medicoSeleccionadoId,
          {
            signal: controller.signal,
          },
        )

        if (!controller.signal.aborted) {
          const lista = (Array.isArray(data) ? data : [])
            .map(normalizarDisponibilidad)
            .filter(Boolean)
            .sort(
              (a, b) =>
                (a.dia ?? 8) - (b.dia ?? 8) ||
                a.horaInicio.localeCompare(b.horaInicio) ||
                a.id - b.id,
            )
          setDisponibilidades(lista)
        }
      } catch (requestError) {
        if (requestError?.name === 'AbortError') {
          return
        }

        if (!controller.signal.aborted) {
          setDisponibilidades([])
          setErrorAgenda(
            requestError?.message ||
              'No se pudo cargar la agenda del médico.',
          )
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoAgenda(false)
        }
      }
    }

    cargarAgenda()

    return () => {
      controller.abort()
    }
  }, [medicoSeleccionadoId, recargaAgenda])

  const visibles = useMemo(
    () =>
      disponibilidades.filter((disponibilidad) => {
        if (diaFiltro && disponibilidad.dia !== Number(diaFiltro)) {
          return false
        }

        if (estadoFiltro === 'activas' && !disponibilidad.activa) {
          return false
        }

        if (estadoFiltro === 'inactivas' && disponibilidad.activa) {
          return false
        }

        return true
      }),
    [disponibilidades, diaFiltro, estadoFiltro],
  )

  function handleMedicoChange(event) {
    const value = event.target.value
    setMedicoId(value)
    setSearchParams(value ? { medicoId: value } : {}, { replace: true })
    setDisponibilidades([])
    setCargandoAgenda(true)
    setErrorAgenda('')
    setExito('')
    setErrorAccion('')
    setDiaFiltro('')
    setEstadoFiltro('')
  }

  function abrirNueva() {
    setEditando(null)
    setExito('')
    setErrorAccion('')
    setModalAbierto(true)
  }

  function abrirEditar(disponibilidad) {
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
        medicoId: Number(medicoSeleccionadoId),
      })
      setExito('Franja horaria creada correctamente.')
    }

    setModalAbierto(false)
    setEditando(null)
    setCargandoAgenda(true)
    setRecargaAgenda((actual) => actual + 1)
  }

  async function handleCambiarEstado(disponibilidad) {
    setCambiandoId(disponibilidad.id)
    setErrorAccion('')
    setExito('')

    try {
      await cambiarEstadoDisponibilidad(disponibilidad.id, !disponibilidad.activa)
      setExito(
        `Franja del ${getNombreDia(disponibilidad.dia)} (${disponibilidad.horaInicio} a ${disponibilidad.horaFin}) ${
          disponibilidad.activa ? 'desactivada' : 'activada'
        } correctamente.`,
      )
      setCargandoAgenda(true)
      setRecargaAgenda((actual) => actual + 1)
    } catch (requestError) {
      setErrorAccion(
        requestError?.message ||
          'No se pudo cambiar el estado de la franja horaria.',
      )
    } finally {
      setCambiandoId(null)
    }
  }

  return (
    <section className="page">
      <header className="page-header page-header--row">
        <div>
          <p className="page-eyebrow">Administración</p>
          <h1>Agendas</h1>
          <p className="page-subtitle">
            Gestioná la disponibilidad horaria semanal de cada médico por
            especialidad.
          </p>
        </div>

        <Link className="admin-button admin-button--ghost" to="/admin/medicos">
          Ver médicos
        </Link>
      </header>

      {cargandoDatos && <LoadingState mensaje="Cargando médicos y especialidades..." />}

      {!cargandoDatos && errorDatos && (
        <Alert variant="error" title="No se pudieron cargar los datos">
          {errorDatos}{' '}
          <button
            type="button"
            className="admin-button admin-button--ghost admin-button--small"
            onClick={() => setRecargaDatos((actual) => actual + 1)}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargandoDatos && !errorDatos && medicos.length === 0 && (
        <Alert variant="info" title="Sin médicos registrados">
          Necesitás al menos un médico para cargar su agenda.{' '}
          <Link to="/admin/usuarios/nuevo?rol=Medico">Crear médico</Link>
        </Alert>
      )}

      {!cargandoDatos && !errorDatos && medicos.length > 0 && (
        <>
          <section className="admin-toolbar" aria-label="Selección de médico">
            <div className="admin-filters admin-filters--one">
              <div className="form-field">
                <label htmlFor="agendas-medico">Médico</label>
                <select
                  id="agendas-medico"
                  value={medicoSeleccionadoId}
                  onChange={handleMedicoChange}
                >
                  {medicos.map((medico) => (
                    <option key={medico.id} value={medico.id}>
                      {medico.nombreCompleto || `Médico ${medico.id}`}
                      {medico.matricula ? ` — Mat. ${medico.matricula}` : ''}
                      {` (${medico.estado})`}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          {medicoSeleccionado && (
            <section
              className="admin-card admin-agenda-summary"
              aria-label="Datos del médico seleccionado"
            >
              <div className="admin-agenda-summary-body">
                <p className="admin-section-eyebrow">Agenda de</p>
                <h2>
                  {medicoSeleccionado.nombreCompleto ||
                    `Médico ${medicoSeleccionado.id}`}
                </h2>
                <p className="admin-user-email">
                  Matrícula {medicoSeleccionado.matricula || '—'}
                  {medicoSeleccionado.email
                    ? ` · ${medicoSeleccionado.email}`
                    : ''}
                </p>
                {medicoSeleccionado.especialidades.length > 0 ? (
                  <div className="admin-tag-list">
                    {medicoSeleccionado.especialidades.map((especialidad) => (
                      <span className="admin-tag" key={especialidad}>
                        {especialidad}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="admin-user-email">
                    Sin especialidades con agenda activa
                  </span>
                )}
              </div>

              <div className="admin-row-actions">
                <span
                  className={`status-badge status-badge--${getEstadoBadgeClass(
                    medicoSeleccionado.estado,
                  )}`}
                >
                  {medicoSeleccionado.estado}
                </span>
                <button
                  type="button"
                  className="admin-button admin-button--primary"
                  onClick={abrirNueva}
                  disabled={!medicoSeleccionado.activo}
                  title={
                    medicoSeleccionado.activo
                      ? 'Agregar una franja horaria'
                      : 'Reactivá al médico para crear nuevas franjas'
                  }
                >
                  Nueva franja
                </button>
              </div>
            </section>
          )}

          {medicoSeleccionado && !medicoSeleccionado.activo && (
            <Alert variant="warning" title="Médico inactivo">
              Un médico inactivo no puede recibir nuevas franjas. Podés
              reactivarlo desde Usuarios para habilitar el alta.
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

          {medicoSeleccionadoId && (
            <>
              <section className="admin-toolbar" aria-label="Filtros de agenda">
                <div className="admin-filters admin-filters--two">
                  <div className="form-field">
                    <label htmlFor="agendas-filtro-dia">Día</label>
                    <select
                      id="agendas-filtro-dia"
                      value={diaFiltro}
                      onChange={(event) => setDiaFiltro(event.target.value)}
                      disabled={cargandoAgenda}
                    >
                      <option value="">Todos los días</option>
                      {DIAS_SEMANA.map((dia) => (
                        <option key={dia.id} value={dia.id}>
                          {dia.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="agendas-filtro-estado">Estado</label>
                    <select
                      id="agendas-filtro-estado"
                      value={estadoFiltro}
                      onChange={(event) => setEstadoFiltro(event.target.value)}
                      disabled={cargandoAgenda}
                    >
                      <option value="">Todas las franjas</option>
                      <option value="activas">Solo activas</option>
                      <option value="inactivas">Solo inactivas</option>
                    </select>
                  </div>
                </div>

                <span className="admin-page-info" aria-live="polite">
                  {visibles.length} de {disponibilidades.length} franjas
                </span>
              </section>

              {cargandoAgenda && (
                <LoadingState mensaje="Cargando agenda del médico..." />
              )}

              {!cargandoAgenda && errorAgenda && (
                <Alert variant="error" title="No se pudo cargar la agenda">
                  {errorAgenda}{' '}
                  <button
                    type="button"
                    className="admin-button admin-button--ghost admin-button--small"
                    onClick={() => setRecargaAgenda((actual) => actual + 1)}
                  >
                    Reintentar
                  </button>
                </Alert>
              )}

              {!cargandoAgenda &&
                !errorAgenda &&
                disponibilidades.length === 0 && (
                  <Alert variant="info" title="Sin franjas cargadas">
                    Este médico todavía no tiene disponibilidad horaria
                    registrada. Usá “Nueva franja” para agregar la primera.
                  </Alert>
                )}

              {!cargandoAgenda &&
                !errorAgenda &&
                disponibilidades.length > 0 &&
                visibles.length === 0 && (
                  <Alert variant="info" title="Sin resultados">
                    No hay franjas que coincidan con los filtros seleccionados.
                  </Alert>
                )}

              {!cargandoAgenda &&
                !errorAgenda &&
                disponibilidades.length > 0 &&
                visibles.length > 0 && (
                  <div className="admin-table-wrapper">
                    <table className="admin-table">
                      <caption className="admin-visually-hidden">
                        Franjas horarias del médico seleccionado
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Día</th>
                          <th scope="col">Especialidad</th>
                          <th scope="col">Horario</th>
                          <th scope="col">Estado</th>
                          <th scope="col">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibles.map((disponibilidad) => {
                          const procesando =
                            Number(cambiandoId) === Number(disponibilidad.id)

                          return (
                            <tr key={disponibilidad.id}>
                              <td>{getNombreDia(disponibilidad.dia)}</td>
                              <td>
                                {disponibilidad.especialidadNombre || '—'}
                              </td>
                              <td>
                                {disponibilidad.horaInicio} a{' '}
                                {disponibilidad.horaFin} h
                              </td>
                              <td>
                                <span
                                  className={`status-badge status-badge--${
                                    disponibilidad.activa
                                      ? 'activo'
                                      : 'inactivo'
                                  }`}
                                >
                                  {disponibilidad.activa ? 'Activa' : 'Inactiva'}
                                </span>
                              </td>
                              <td>
                                <div className="admin-row-actions">
                                  <button
                                    type="button"
                                    className="admin-button admin-button--ghost admin-button--small"
                                    onClick={() => abrirEditar(disponibilidad)}
                                    disabled={procesando}
                                  >
                                    Editar
                                  </button>
                                  <button
                                    type="button"
                                    className={`admin-button admin-button--small ${
                                      disponibilidad.activa
                                        ? 'admin-button--danger'
                                        : 'admin-button--primary'
                                    }`}
                                    onClick={() =>
                                      handleCambiarEstado(disponibilidad)
                                    }
                                    disabled={procesando}
                                  >
                                    {procesando
                                      ? 'Procesando...'
                                      : disponibilidad.activa
                                        ? 'Desactivar'
                                        : 'Activar'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
            </>
          )}
        </>
      )}

      {modalAbierto && (
        <DisponibilidadModal
          disponibilidad={editando}
          especialidades={especialidades}
          onGuardar={handleGuardar}
          onClose={cerrarModal}
        />
      )}
    </section>
  )
}

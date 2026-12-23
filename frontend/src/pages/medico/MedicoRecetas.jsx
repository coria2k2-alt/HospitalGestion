import { useState } from 'react'
import { Link } from 'react-router'
import RecetaDetalleModal from '../../components/recetas/RecetaDetalleModal.jsx'
import RecetaFormModal from '../../components/recetas/RecetaFormModal.jsx'
import RecetasFiltros from '../../components/recetas/RecetasFiltros.jsx'
import RecetasLista from '../../components/recetas/RecetasLista.jsx'
import Alert from '../../components/ui/Alert.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { usePerfil } from '../../hooks/usePerfil.js'
import { useRecetasMedico } from '../../hooks/useRecetasMedico.js'
import { getEstadoAtencionInfo } from '../../services/atencionesService.js'
import { crearReceta } from '../../services/recetasService.js'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function MedicoRecetas() {
  const {
    perfil,
    cargando: cargandoPerfil,
    error: errorPerfil,
    recargar: recargarPerfil,
  } = usePerfil()
  const {
    recetas,
    total,
    pagina,
    totalPaginas,
    cargandoRecetas,
    errorRecetas,
    atencionesDisponibles,
    cargandoAtenciones,
    errorAtenciones,
    filtroPaciente,
    filtroDesde,
    filtroHasta,
    rangoInvalido,
    hayFiltros,
    cambiarFiltroPaciente,
    cambiarFiltroDesde,
    cambiarFiltroHasta,
    limpiarFiltros,
    irAPagina,
    recargarRecetas,
    recargarAtenciones,
  } = useRecetasMedico(perfil?.medicoId ?? null)

  const [atencionSeleccionadaId, setAtencionSeleccionadaId] = useState('')
  const [modalReceta, setModalReceta] = useState(false)
  const [creandoReceta, setCreandoReceta] = useState(false)
  const [modalError, setModalError] = useState('')
  const [exito, setExito] = useState('')
  const [recetaSeleccionada, setRecetaSeleccionada] = useState(null)

  const atencionSeleccionada =
    atencionesDisponibles.find(
      (atencion) => String(atencion.id) === atencionSeleccionadaId,
    ) ?? null

  const handleCrearReceta = async (datos) => {
    setCreandoReceta(true)
    setModalError('')
    setExito('')

    try {
      const creada = await crearReceta(datos)
      setModalReceta(false)
      setExito(
        creada?.id
          ? `La receta #${creada.id} se emitió correctamente.`
          : 'La receta se emitió correctamente.',
      )
      recargarRecetas()
    } catch (requestError) {
      setModalError(
        requestError?.message || 'No se pudo emitir la receta.',
      )
    } finally {
      setCreandoReceta(false)
    }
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
      <header className="page-header">
        <p className="page-eyebrow">Portal médico</p>
        <h1>Recetas</h1>
        <p className="page-subtitle">
          Emití recetas para tus atenciones no canceladas y consultá tu
          historial con filtros por paciente y fecha.
        </p>
      </header>

      <Link className="perfil-link" to="/medico">
        Volver al inicio
      </Link>

      {exito && <Alert variant="success">{exito}</Alert>}

      <section className="clinica-card">
        <header className="clinica-card-header">
          <div>
            <h2>Emitir receta</h2>
            <p className="clinica-muted clinica-small">
              Elegí una atención en curso o cerrada. Las atenciones canceladas
              no permiten emitir recetas.
            </p>
          </div>
        </header>

        {cargandoAtenciones && (
          <LoadingState mensaje="Cargando tus atenciones..." />
        )}

        {!cargandoAtenciones && errorAtenciones && (
          <Alert variant="error" title="No se pudieron cargar tus atenciones">
            {errorAtenciones}{' '}
            <button
              type="button"
              className="perfil-link-button"
              onClick={recargarAtenciones}
            >
              Reintentar
            </button>
          </Alert>
        )}

        {!cargandoAtenciones &&
          !errorAtenciones &&
          atencionesDisponibles.length === 0 && (
            <EmptyState
              titulo="Sin atenciones disponibles"
              descripcion="Todavía no tenés atenciones en curso o cerradas para emitir recetas."
            />
          )}

        {!cargandoAtenciones &&
          !errorAtenciones &&
          atencionesDisponibles.length > 0 && (
            <div className="recetas-emision-controles">
              <div className="clinica-field recetas-emision-selector">
                <label htmlFor="recetas-atencion">Atención</label>
                <select
                  id="recetas-atencion"
                  value={
                    atencionSeleccionada
                      ? String(atencionSeleccionada.id)
                      : ''
                  }
                  onChange={(event) =>
                    setAtencionSeleccionadaId(event.target.value)
                  }
                >
                  <option value="">Seleccioná una atención...</option>
                  {atencionesDisponibles.map((atencion) => (
                    <option key={atencion.id} value={atencion.id}>
                      #{atencion.id} · {atencion.pacienteNombreCompleto} ·{' '}
                      {getEstadoAtencionInfo(atencion.estado).nombre} ·{' '}
                      {formatFechaHoraLocal(atencion.fechaCreacion)}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                className="perfil-button perfil-button--primary"
                onClick={() => {
                  setModalError('')
                  setModalReceta(true)
                }}
                disabled={!atencionSeleccionada}
              >
                Emitir receta
              </button>
            </div>
          )}
      </section>

      <section className="clinica-card">
        <header className="clinica-card-header">
          <div>
            <h2>Historial de recetas</h2>
            <p className="clinica-muted clinica-small">
              {cargandoRecetas || errorRecetas
                ? 'Recetas emitidas en tus atenciones.'
                : `${total} receta${total === 1 ? '' : 's'} ${
                    hayFiltros ? 'con los filtros aplicados' : 'emitidas'
                  }.`}
            </p>
          </div>
        </header>

        <RecetasFiltros
          filtroPaciente={filtroPaciente}
          filtroDesde={filtroDesde}
          filtroHasta={filtroHasta}
          rangoInvalido={rangoInvalido}
          hayFiltros={hayFiltros}
          onCambiarPaciente={cambiarFiltroPaciente}
          onCambiarDesde={cambiarFiltroDesde}
          onCambiarHasta={cambiarFiltroHasta}
          onLimpiar={limpiarFiltros}
        />

        {cargandoRecetas && (
          <LoadingState mensaje="Cargando tus recetas..." />
        )}

        {!cargandoRecetas && errorRecetas && (
          <Alert variant="error" title="No se pudieron cargar tus recetas">
            {errorRecetas}{' '}
            <button
              type="button"
              className="perfil-link-button"
              onClick={recargarRecetas}
            >
              Reintentar
            </button>
          </Alert>
        )}

        {!cargandoRecetas && !errorRecetas && rangoInvalido && (
          <Alert variant="warning">
            La fecha &quot;Desde&quot; no puede ser posterior a la fecha
            &quot;Hasta&quot;.
          </Alert>
        )}

        {!cargandoRecetas &&
          !errorRecetas &&
          !rangoInvalido &&
          recetas.length === 0 && (
            <EmptyState
              titulo="Sin recetas"
              descripcion={
                hayFiltros
                  ? 'No se encontraron recetas con esos filtros.'
                  : 'Todavía no emitiste recetas.'
              }
            />
          )}

        {!cargandoRecetas &&
          !errorRecetas &&
          !rangoInvalido &&
          recetas.length > 0 && (
            <>
              <RecetasLista
                recetas={recetas}
                onVerDetalle={setRecetaSeleccionada}
                mostrarPaciente
                mostrarMedico={false}
              />

              <div className="recetas-paginacion">
                <button
                  type="button"
                  className="perfil-link-button"
                  onClick={() => irAPagina(pagina - 1)}
                  disabled={pagina <= 1}
                >
                  Anterior
                </button>
                <span className="clinica-muted clinica-small">
                  Página {pagina} de {totalPaginas} · {total} receta
                  {total === 1 ? '' : 's'}
                </span>
                <button
                  type="button"
                  className="perfil-link-button"
                  onClick={() => irAPagina(pagina + 1)}
                  disabled={pagina >= totalPaginas}
                >
                  Siguiente
                </button>
              </div>
            </>
          )}
      </section>

      {modalReceta && atencionSeleccionada && (
        <RecetaFormModal
          atencion={atencionSeleccionada}
          onClose={() => setModalReceta(false)}
          onConfirm={handleCrearReceta}
          cargando={creandoReceta}
          error={modalError}
        />
      )}

      {recetaSeleccionada && (
        <RecetaDetalleModal
          receta={recetaSeleccionada}
          onClose={() => setRecetaSeleccionada(null)}
        />
      )}
    </section>
  )
}

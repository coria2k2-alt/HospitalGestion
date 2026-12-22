import { Link } from 'react-router'
import HistorialPaciente from '../atenciones/HistorialPaciente.jsx'
import Alert from '../ui/Alert.jsx'
import EmptyState from '../ui/EmptyState.jsx'
import LoadingState from '../ui/LoadingState.jsx'
import { formatFecha } from '../../services/perfilService.js'

export default function HistoriaClinicaPaciente({
  pacienteSeleccionadoId,
  historia,
  cargando,
  error,
  onReintentar,
}) {
  if (!pacienteSeleccionadoId) {
    return (
      <section
        className="historia-panel historia-panel--detalle"
        aria-label="Historia clínica del paciente"
      >
        <EmptyState
          titulo="Seleccioná un paciente"
          descripcion="Elegí un paciente de la lista para consultar sus antecedentes y evolución clínica."
        />
      </section>
    )
  }

  if (cargando) {
    return (
      <section
        className="historia-panel historia-panel--detalle"
        aria-label="Historia clínica del paciente"
      >
        <LoadingState mensaje="Cargando historia clínica..." />
      </section>
    )
  }

  if (error) {
    return (
      <section
        className="historia-panel historia-panel--detalle"
        aria-label="Historia clínica del paciente"
      >
        <Alert variant="error" title="No se pudo cargar la historia clínica">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={onReintentar}
          >
            Reintentar
          </button>
        </Alert>
      </section>
    )
  }

  if (!historia) {
    return null
  }

  const paciente = historia.paciente ?? {}
  const atenciones = Array.isArray(historia.atenciones)
    ? historia.atenciones
    : []
  const entradas = Array.isArray(historia.entradas) ? historia.entradas : []
  const etiquetaAtenciones = `${atenciones.length} ${
    atenciones.length === 1 ? 'atención' : 'atenciones'
  }`
  const etiquetaEntradas = `${entradas.length} ${
    entradas.length === 1 ? 'entrada' : 'entradas'
  }`

  return (
    <section
      className="historia-panel historia-panel--detalle"
      aria-label="Historia clínica del paciente"
    >
      <header className="historia-detalle-header">
        <div>
          <p className="page-eyebrow">Historia clínica</p>
          <h2>{paciente.nombreCompleto || 'Paciente'}</h2>
          <p className="clinica-muted clinica-small">
            Solo lectura · Antecedentes y evolución
          </p>
        </div>
        <Link className="perfil-link" to="/medico/atenciones">
          Ir a atenciones
        </Link>
      </header>

      <div className="perfil-summary">
        <div className="perfil-summary-item">
          <span className="perfil-summary-label">DNI</span>
          <span className="perfil-summary-value">
            {paciente.dni || 'Sin registrar'}
          </span>
        </div>
        <div className="perfil-summary-item">
          <span className="perfil-summary-label">Fecha de nacimiento</span>
          <span className="perfil-summary-value">
            {formatFecha(paciente.fechaNacimiento)}
          </span>
        </div>
        <div className="perfil-summary-item">
          <span className="perfil-summary-label">Obra social</span>
          <span className="perfil-summary-value">
            {paciente.obraSocial || 'Sin registrar'}
          </span>
        </div>
        <div className="perfil-summary-item">
          <span className="perfil-summary-label">Número de afiliado</span>
          <span className="perfil-summary-value">
            {paciente.numeroAfiliado || 'Sin registrar'}
          </span>
        </div>
      </div>

      <Alert variant="info">
        La historia clínica se consulta en modo lectura. Para registrar una
        evolución, ingresá al detalle de una atención.
      </Alert>

      <section className="clinica-section">
        <div className="clinica-section-header">
          <div>
            <h2>Antecedentes y evolución</h2>
            <p className="clinica-muted clinica-small">
              Incluye atenciones de todos los médicos del hospital.
            </p>
          </div>
          <p className="clinica-muted clinica-small">
            {etiquetaAtenciones} · {etiquetaEntradas}
          </p>
        </div>

        <HistorialPaciente
          atenciones={atenciones}
          entradas={entradas}
          mensajeVacio="Este paciente todavía no tiene atenciones registradas."
        />
      </section>
    </section>
  )
}

import { Link } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useAuth } from '../../context/AuthContext.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import {
  formatFecha,
  getNombreCompleto,
} from '../../services/perfilService.js'
import { getRoleLabel } from '../../services/usuariosService.js'

const MODULES = [
  {
    title: 'Turnos',
    description: 'Reserva y cancelación de turnos con los médicos disponibles.',
    to: '/paciente/turnos',
    linkLabel: 'Ir a turnos',
  },
  {
    title: 'Historial',
    description: 'Consulta de la historia clínica y las atenciones recibidas.',
    to: '/paciente/historial',
    linkLabel: 'Ver historial',
  },
  {
    title: 'Recetas',
    description: 'Consulta de las recetas emitidas por los médicos.',
    to: '/paciente/recetas',
    linkLabel: 'Ver recetas',
  },
]

export default function PacienteHome() {
  const { usuario, rol } = useAuth()
  const { perfil, cargando, error, recargar } = usePerfil()

  const nombre =
    getNombreCompleto(perfil) ||
    usuario?.nombreCompleto ||
    usuario?.email ||
    'paciente'
  const rolVisible = getRoleLabel(perfil?.rolNombre) || rol

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Portal del paciente</p>
        <h1>Hola, {nombre}</h1>
        <p className="page-subtitle">
          Sesión iniciada como {rolVisible}. Desde acá vas a gestionar tus turnos
          y consultar tu información médica.
        </p>
      </header>

      {cargando && <LoadingState mensaje="Cargando tus datos..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar tus datos">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && perfil && (
        <article className="page-card">
          <h2>Mis datos</h2>
          <div className="perfil-summary">
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">DNI</span>
              <span className="perfil-summary-value">{perfil.dni}</span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Fecha de nacimiento</span>
              <span className="perfil-summary-value">
                {formatFecha(perfil.fechaNacimiento)}
              </span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Obra social</span>
              <span className="perfil-summary-value">
                {perfil.obraSocial || 'Sin registrar'}
              </span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Teléfono</span>
              <span className="perfil-summary-value">
                {perfil.telefono || 'Sin registrar'}
              </span>
            </div>
          </div>
          <div className="perfil-card-actions">
            <Link className="perfil-link" to="/perfil">
              Editar mi perfil
            </Link>
          </div>
        </article>
      )}

      <div className="page-grid">
        {MODULES.map((modulo) => (
          <article className="page-card" key={modulo.title}>
            <h2>{modulo.title}</h2>
            <p>{modulo.description}</p>
            {modulo.to ? (
              <Link className="page-card-link" to={modulo.to}>
                {modulo.linkLabel}
              </Link>
            ) : (
              <span className="page-card-tag">Próximamente</span>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

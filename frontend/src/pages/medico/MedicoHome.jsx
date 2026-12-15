import { Link } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useAuth } from '../../context/AuthContext.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import { getNombreCompleto } from '../../services/perfilService.js'
import { getRoleLabel } from '../../services/usuariosService.js'

const MODULES = [
  {
    title: 'Agenda',
    description: 'Consulta de turnos asignados y disponibilidad horaria.',
  },
  {
    title: 'Atenciones',
    description: 'Registro de la atención médica del paciente.',
    to: '/medico/atenciones',
    linkLabel: 'Ir a atenciones',
  },
  {
    title: 'Historia clínica',
    description: 'Evolución clínica y antecedentes del paciente.',
  },
  {
    title: 'Recetas',
    description:
      'Emisión y consulta de recetas desde el detalle de cada atención.',
  },
]

export default function MedicoHome() {
  const { usuario, rol } = useAuth()
  const { perfil, cargando, error, recargar } = usePerfil()

  const nombre =
    getNombreCompleto(perfil) ||
    usuario?.nombreCompleto ||
    usuario?.email ||
    'médico'
  const rolVisible = getRoleLabel(perfil?.rolNombre) || rol

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Panel médico</p>
        <h1>Hola, {nombre}</h1>
        <p className="page-subtitle">
          Sesión iniciada como {rolVisible}. Desde acá vas a concentrar la
          atención de tus pacientes.
        </p>
      </header>

      {cargando && <LoadingState mensaje="Cargando tu ficha profesional..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudo cargar tu ficha">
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
          <h2>Mi ficha profesional</h2>
          <div className="perfil-summary">
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Matrícula</span>
              <span className="perfil-summary-value">
                {perfil.matricula || 'Sin registrar'}
              </span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Teléfono de contacto</span>
              <span className="perfil-summary-value">
                {perfil.telefonoContacto || 'Sin registrar'}
              </span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Email</span>
              <span className="perfil-summary-value">{perfil.email}</span>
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

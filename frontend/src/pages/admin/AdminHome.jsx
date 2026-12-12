import { Link } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import { useAuth } from '../../context/AuthContext.js'

const MODULES = [
  {
    title: 'Usuarios',
    description:
      'Listado por rol y estado, alta de administradores/médicos, edición y activación.',
    to: '/admin/usuarios',
  },
  {
    title: 'Médicos',
    description:
      'Datos de los profesionales, matrícula y contacto, vinculados a su cuenta.',
  },
  {
    title: 'Especialidades y consultorios',
    description:
      'Catálogos necesarios para organizar la oferta médica del hospital.',
  },
  {
    title: 'Agendas',
    description:
      'Disponibilidad horaria de cada médico para la futura reserva de turnos.',
  },
]

export default function AdminHome() {
  const { usuario, rol } = useAuth()

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Panel de administración</p>
        <h1>Hola, {usuario?.email || 'administrador'}</h1>
        <p className="page-subtitle">
          Sesión iniciada como {rol}. Desde acá se gestionará la operación
          administrativa del hospital.
        </p>
      </header>

      <Alert variant="info" title="Gestión de usuarios disponible">
        El módulo de Usuarios ya está operativo. Médicos, especialidades,
        consultorios y agendas se incorporarán en próximas tareas.
      </Alert>

      <div className="page-grid">
        {MODULES.map((modulo) => (
          <article className="page-card" key={modulo.title}>
            <h2>{modulo.title}</h2>
            <p>{modulo.description}</p>
            {modulo.to ? (
              <Link className="page-card-link" to={modulo.to}>
                Gestionar usuarios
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

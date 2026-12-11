import Alert from '../../components/ui/Alert.jsx'
import { useAuth } from '../../context/AuthContext.js'

const MODULES = [
  {
    title: 'Turnos',
    description: 'Reserva y cancelación de turnos con los médicos disponibles.',
  },
  {
    title: 'Historial',
    description: 'Consulta de la historia clínica y las atenciones recibidas.',
  },
  {
    title: 'Recetas',
    description: 'Consulta de las recetas emitidas por los médicos.',
  },
]

export default function PacienteHome() {
  const { usuario, rol } = useAuth()

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Portal del paciente</p>
        <h1>Hola, {usuario?.email || 'paciente'}</h1>
        <p className="page-subtitle">
          Sesión iniciada como {rol}. Desde acá vas a gestionar tus turnos y
          consultar tu información médica.
        </p>
      </header>

      <Alert variant="info" title="Módulo en construcción">
        Las vistas del paciente se implementan en la Tarea #13.
      </Alert>

      <div className="page-grid">
        {MODULES.map((modulo) => (
          <article className="page-card" key={modulo.title}>
            <h2>{modulo.title}</h2>
            <p>{modulo.description}</p>
            <span className="page-card-tag">Próximamente</span>
          </article>
        ))}
      </div>
    </section>
  )
}

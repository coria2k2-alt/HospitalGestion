import Alert from '../../components/ui/Alert.jsx'
import { useAuth } from '../../context/AuthContext.js'

const MODULES = [
  {
    title: 'Agenda',
    description: 'Consulta de turnos asignados y disponibilidad horaria.',
  },
  {
    title: 'Atenciones',
    description: 'Registro de la atención médica del paciente.',
  },
  {
    title: 'Historia clínica',
    description: 'Evolución clínica y antecedentes del paciente.',
  },
  {
    title: 'Recetas',
    description: 'Emisión y consulta de recetas médicas.',
  },
]

export default function MedicoHome() {
  const { usuario, rol } = useAuth()

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Panel médico</p>
        <h1>Hola, {usuario?.email || 'médico'}</h1>
        <p className="page-subtitle">
          Sesión iniciada como {rol}. Acá se concentrará la atención de los
          pacientes.
        </p>
      </header>

      <Alert variant="info" title="Módulo en construcción">
        Las vistas clínicas del médico se implementan en la Tarea #13.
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

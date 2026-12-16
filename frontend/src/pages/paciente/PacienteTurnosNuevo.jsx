import { Link } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'

export default function PacienteTurnosNuevo() {
  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Nuevo turno</p>
        <h1>Solicitar turno</h1>
      </header>

      <Alert variant="info">
        La reserva de nuevos turnos se habilitará en la próxima entrega. Por
        ahora podés consultar, reprogramar y cancelar tus turnos existentes.
      </Alert>

      <div className="perfil-card-actions">
        <Link className="perfil-link" to="/paciente/turnos">
          Volver a mis turnos
        </Link>
      </div>
    </section>
  )
}

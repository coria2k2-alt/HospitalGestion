import { Link, useNavigate } from 'react-router'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import CrearTurnoFormulario from '../../components/turnos/CrearTurnoFormulario.jsx'
import { usePerfil } from '../../hooks/usePerfil.js'

export default function PacienteTurnosNuevo() {
  const navigate = useNavigate()
  const {
    perfil,
    cargando: cargandoPerfil,
    error: errorPerfil,
    recargar: recargarPerfil,
  } = usePerfil()

  const handleTurnoCreado = (turno) => {
    navigate('/paciente/turnos', {
      replace: true,
      state: { turnoCreado: turno },
    })
  }

  if (cargandoPerfil) {
    return (
      <section className="page">
        <LoadingState mensaje="Cargando información del paciente..." />
      </section>
    )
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

  if (!perfil?.pacienteId) {
    return (
      <section className="page">
        <Alert variant="warning">
          No se encontró un perfil de paciente asociado a esta cuenta.
        </Alert>
      </section>
    )
  }

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Nuevo turno</p>
        <h1>Solicitar turno</h1>
        <p className="page-subtitle">
          Elegí especialidad, médico, fecha y horario disponible para reservar
          tu cita.
        </p>
      </header>

      <Link className="perfil-link" to="/paciente/turnos">
        Volver a mis turnos
      </Link>

      <CrearTurnoFormulario
        perfil={perfil}
        onTurnoCreado={handleTurnoCreado}
      />
    </section>
  )
}

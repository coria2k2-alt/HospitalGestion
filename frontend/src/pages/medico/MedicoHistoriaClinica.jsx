import { Link } from 'react-router'
import BuscadorPacientesHistoria from '../../components/historia/BuscadorPacientesHistoria.jsx'
import HistoriaClinicaPaciente from '../../components/historia/HistoriaClinicaPaciente.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useHistoriaClinicaMedico } from '../../hooks/useHistoriaClinicaMedico.js'
import { usePerfil } from '../../hooks/usePerfil.js'

export default function MedicoHistoriaClinica() {
  const { perfil, cargando: cargandoPerfil, error: errorPerfil, recargar } =
    usePerfil()
  const habilitado = Boolean(perfil?.medicoId)

  const {
    busqueda,
    pacientes,
    total,
    pagina,
    totalPaginas,
    cargandoPacientes,
    errorPacientes,
    pacienteSeleccionadoId,
    historia,
    cargandoHistoria,
    errorHistoria,
    buscar,
    limpiarBusqueda,
    irAPagina,
    seleccionarPaciente,
    recargarPacientes,
    recargarHistoria,
  } = useHistoriaClinicaMedico({ habilitado })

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
            onClick={recargar}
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
        <p className="page-eyebrow">Panel médico</p>
        <h1>Historia clínica</h1>
        <p className="page-subtitle">
          Buscá pacientes vinculados a tu agenda o atenciones y consultá sus
          antecedentes y evolución en modo lectura.
        </p>
      </header>

      <Link className="perfil-link" to="/medico">
        Volver al inicio
      </Link>

      <div className="historia-layout">
        <BuscadorPacientesHistoria
          key={busqueda}
          busqueda={busqueda}
          pacientes={pacientes}
          total={total}
          pagina={pagina}
          totalPaginas={totalPaginas}
          cargando={cargandoPacientes}
          error={errorPacientes}
          pacienteSeleccionadoId={pacienteSeleccionadoId}
          onBuscar={buscar}
          onLimpiar={limpiarBusqueda}
          onCambiarPagina={irAPagina}
          onSeleccionar={seleccionarPaciente}
          onReintentar={recargarPacientes}
        />

        <HistoriaClinicaPaciente
          pacienteSeleccionadoId={pacienteSeleccionadoId}
          historia={historia}
          cargando={cargandoHistoria}
          error={errorHistoria}
          onReintentar={recargarHistoria}
        />
      </div>
    </section>
  )
}

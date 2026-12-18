import { Link } from 'react-router'
import { ROLES } from '../../context/AuthContext.js'

const EQUIPO_FALLBACK =
  'Equipo profesional a confirmar. Consultá los profesionales disponibles al solicitar un turno.'

export default function EspecialidadCard({ especialidad, rol }) {
  const descripcion = especialidad.descripcion
    ? especialidad.descripcion
    : 'Sin descripción disponible.'
  const duracion = especialidad.duracionTurnoMinutos
    ? `${especialidad.duracionTurnoMinutos} minutos`
    : 'Duración no informada'

  return (
    <article className="especialidades-card">
      <header className="especialidades-card-header">
        <h3>{especialidad.nombre}</h3>
        <span className="especialidades-duration">{duracion}</span>
      </header>

      <p className="especialidades-description">{descripcion}</p>

      <section
        className="especialidades-team"
        aria-label={`Equipo profesional de ${especialidad.nombre}`}
      >
        <h4 className="especialidades-team-title">Equipo profesional</h4>
        <p className="especialidades-team-fallback">{EQUIPO_FALLBACK}</p>
      </section>

      <details className="especialidades-details">
        <summary>Consultar información</summary>
        <div className="especialidades-details-body">
          <p>
            Duración estimada del turno: <strong>{duracion}</strong>.
          </p>
          <p>
            Para reservar un turno necesitás hacerlo desde el portal de
            pacientes o comunicarte con el hospital. Ante una urgencia,
            acercate a la guardia.
          </p>
        </div>
      </details>

      <div className="especialidades-actions">
        {rol === ROLES.PACIENTE && (
          <>
            <Link
              className="especialidades-button especialidades-button--primary"
              to="/paciente/turnos/nuevo"
            >
              Solicitar turno
            </Link>
            <p className="especialidades-note">
              El formulario de reserva online se habilita próximamente; por
              ahora podés consultar tus turnos existentes.
            </p>
          </>
        )}

        {rol === ROLES.MEDICO && (
          <Link
            className="especialidades-button especialidades-button--ghost"
            to="/medico/atenciones"
          >
            Ver mis atenciones
          </Link>
        )}
      </div>
    </article>
  )
}

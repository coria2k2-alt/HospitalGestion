import { useMemo } from 'react'
import EstadoAtencionBadge from './EstadoAtencionBadge.jsx'
import { formatFechaHoraLocal } from '../../services/turnosService.js'

export default function HistorialPaciente({
  atenciones = [],
  entradas = [],
  mensajeVacio = 'Todavía no tenés atenciones registradas en tu historia clínica.',
}) {
  const entradasPorAtencion = useMemo(() => {
    return entradas.reduce((mapa, entrada) => {
      const lista = mapa.get(entrada.atencionMedicaId) ?? []
      lista.push(entrada)
      mapa.set(entrada.atencionMedicaId, lista)
      return mapa
    }, new Map())
  }, [entradas])

  if (atenciones.length === 0) {
    return (
      <div className="clinica-empty">
        <p>{mensajeVacio}</p>
      </div>
    )
  }

  return (
    <div className="clinica-stack">
      {atenciones.map((atencion) => {
        const entradasAtencion = entradasPorAtencion.get(atencion.id) ?? []

        return (
          <article className="clinica-card" key={atencion.id}>
            <header className="clinica-card-header">
              <div>
                <p className="clinica-muted clinica-small">
                  {formatFechaHoraLocal(atencion.fechaCreacion)}
                </p>
                <h2>Atención #{atencion.id}</h2>
              </div>
              <EstadoAtencionBadge estado={atencion.estado} />
            </header>

            <div className="perfil-summary">
              <div className="perfil-summary-item">
                <span className="perfil-summary-label">Médico</span>
                <span className="perfil-summary-value">
                  {atencion.medicoNombreCompleto}
                </span>
              </div>
              <div className="perfil-summary-item">
                <span className="perfil-summary-label">Diagnóstico</span>
                <span className="perfil-summary-value">
                  {atencion.diagnostico}
                </span>
              </div>
              <div className="perfil-summary-item">
                <span className="perfil-summary-label">Tratamiento</span>
                <span className="perfil-summary-value">
                  {atencion.tratamiento || 'Sin registrar'}
                </span>
              </div>
              <div className="perfil-summary-item">
                <span className="perfil-summary-label">Fecha de cierre</span>
                <span className="perfil-summary-value">
                  {atencion.fechaCierre
                    ? formatFechaHoraLocal(atencion.fechaCierre)
                    : 'Atención abierta'}
                </span>
              </div>
            </div>

            {atencion.observacionesCierre && (
              <p className="clinica-muted">
                <strong>Observaciones de cierre:</strong>{' '}
                {atencion.observacionesCierre}
              </p>
            )}

            <section className="clinica-subsection">
              <h3>Evolución en historia clínica</h3>
              {entradasAtencion.length === 0 ? (
                <p className="clinica-muted">
                  Sin entradas de historia para esta atención.
                </p>
              ) : (
                <ol className="clinica-timeline">
                  {entradasAtencion.map((entrada) => (
                    <li className="clinica-timeline-item" key={entrada.id}>
                      <span className="clinica-timeline-date">
                        {formatFechaHoraLocal(entrada.fechaCreacion)}
                      </span>
                      <p>{entrada.contenido}</p>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </article>
        )
      })}
    </div>
  )
}

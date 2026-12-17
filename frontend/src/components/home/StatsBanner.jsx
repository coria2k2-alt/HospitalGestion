import { ROLES } from '../../context/AuthContext.js'
import Alert from '../ui/Alert.jsx'
import LoadingState from '../ui/LoadingState.jsx'
import { ESTADISTICAS_POR_ROL } from './homeContent.js'

function formatearValor(valor) {
  if (typeof valor === 'number') {
    return valor.toLocaleString('es-AR')
  }

  return valor
}

export default function StatsBanner({
  rol,
  metricas = [],
  cargando = false,
  huboFallo = false,
  error = '',
  onReintentar,
}) {
  const contenido =
    ESTADISTICAS_POR_ROL[rol] ??
    ESTADISTICAS_POR_ROL[ROLES.ADMINISTRADOR]

  const mostrarReintentar =
    !cargando && (Boolean(error) || huboFallo) && typeof onReintentar === 'function'

  return (
    <section className="home-stats" aria-labelledby="home-stats-title">
      <div className="home-stats-header">
        <div>
          <p className="home-stats-eyebrow">{contenido.eyebrow}</p>
          <h2 id="home-stats-title">{contenido.title}</h2>
          <p className="home-stats-subtitle">{contenido.subtitle}</p>
        </div>

        {mostrarReintentar && (
          <button
            type="button"
            className="home-stats-retry"
            onClick={onReintentar}
          >
            Reintentar
          </button>
        )}
      </div>

      {cargando && <LoadingState mensaje="Cargando indicadores..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar los indicadores">
          {error}
        </Alert>
      )}

      {!cargando && !error && huboFallo && (
        <p className="home-stats-partial-notice" role="status">
          Algunos indicadores no se pudieron actualizar. Mostramos los datos
          disponibles.
        </p>
      )}

      {!cargando && !error && metricas.length > 0 && (
        <ul className="home-stats-grid">
          {metricas.map((metrica) => (
            <li
              className={`home-stats-card${
                metrica.disponible ? '' : ' home-stats-card--unavailable'
              }`}
              key={metrica.id}
            >
              <p className="home-stats-card-label">{metrica.etiqueta}</p>
              <p className="home-stats-card-value">
                {metrica.disponible ? formatearValor(metrica.valor) : '—'}
              </p>
              <p className="home-stats-card-detail">
                {metrica.detalle ||
                  (metrica.disponible ? '' : 'No disponible temporalmente')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

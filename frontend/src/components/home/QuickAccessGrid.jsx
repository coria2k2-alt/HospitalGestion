import { Link } from 'react-router'
import { FUTURE_ITEM_LABEL } from './homeContent.js'

export default function QuickAccessGrid({ acciones }) {
  return (
    <section className="home-section" aria-labelledby="home-quick-title">
      <div className="home-section-header">
        <div>
          <p className="home-section-eyebrow">Accesos rápidos</p>
          <h2 id="home-quick-title">¿Qué querés hacer hoy?</h2>
        </div>
        <p className="home-section-subtitle">
          Accedé a las acciones disponibles para tu rol.
        </p>
      </div>

      <div className="home-quick-grid">
        {acciones.map((accion) => (
          <article
            className={`home-quick-card${
              accion.upcoming ? ' home-quick-card--disabled' : ''
            }`}
            key={accion.id}
          >
            <div className="home-quick-card-body">
              <h3>{accion.title}</h3>
              <p>{accion.description}</p>
            </div>

            {accion.upcoming ? (
              <span className="home-quick-tag" aria-disabled="true">
                {FUTURE_ITEM_LABEL}
              </span>
            ) : (
              <Link className="home-quick-link" to={accion.to}>
                {accion.linkLabel}
              </Link>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}

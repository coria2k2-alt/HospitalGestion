import { Link } from 'react-router'
import { HOSPITAL } from './homeContent.js'

export default function HomeHero({
  eyebrow,
  nombre,
  subtitle,
  cta,
  secondary,
}) {
  return (
    <section className="home-hero" aria-labelledby="home-hero-title">
      <div className="home-hero-content">
        <p className="home-hero-eyebrow">{eyebrow}</p>
        <p className="home-hero-institution">{HOSPITAL.nombre}</p>
        <p className="home-hero-estado">
          <span className="home-hero-estado-punto" aria-hidden="true" />
          Atención activa
        </p>
        <h1 id="home-hero-title">Hola, {nombre}</h1>
        <p className="home-hero-subtitle">{subtitle}</p>

        <div className="home-hero-actions">
          {cta && (
            <Link className="home-hero-cta" to={cta.to}>
              {cta.label}
            </Link>
          )}
          {secondary && (
            <Link className="home-hero-secondary" to={secondary.to}>
              {secondary.label}
            </Link>
          )}
        </div>
      </div>

      <div className="home-hero-aside" aria-hidden="true">
        <span className="home-hero-mark">HG</span>
        <p>{HOSPITAL.descripcion}</p>
      </div>
    </section>
  )
}

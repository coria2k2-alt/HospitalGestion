import { HOSPITAL, INFO_INSTITUCIONAL } from './homeContent.js'

export default function HospitalInfo() {
  return (
    <section className="home-section" aria-labelledby="home-info-title">
      <div className="home-section-header">
        <div>
          <p className="home-section-eyebrow">Información hospitalaria</p>
          <h2 id="home-info-title">Sobre {HOSPITAL.nombre}</h2>
        </div>
      </div>

      <div className="home-info-grid">
        {INFO_INSTITUCIONAL.map((bloque) => (
          <article className="home-info-card" key={bloque.id}>
            <h3>{bloque.title}</h3>
            {bloque.description && <p>{bloque.description}</p>}
            {bloque.items && (
              <ul className="home-info-list">
                {bloque.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  )
}


import { useEffect, useState } from 'react'
import { Link } from 'react-router'

const AUTOPLAY_MS = 5000

const DESTACES = [
  {
    id: 'clinica',
    nombre: 'Clínica Médica',
    detalle: 'Atención integral y seguimiento de cuadros agudos y crónicos.',
    duracion: '30 min',
    imagen: '/images/clinica-general.svg',
  },
  {
    id: 'cardiologia',
    nombre: 'Cardiología',
    detalle: 'Control cardiovascular, electrocardiograma y seguimiento.',
    duracion: '45 min',
    imagen: '/images/cardiologia.svg',
  },
  {
    id: 'pediatria',
    nombre: 'Pediatría',
    detalle: 'Cuidado de la salud infantil y control del crecimiento.',
    duracion: '30 min',
    imagen: '/images/pediatria.svg',
  },
  {
    id: 'dermatologia',
    nombre: 'Dermatología',
    detalle: 'Evaluación de piel, cabello y uñas con derivación cuando hace falta.',
    duracion: '20 min',
    imagen: '/images/dermatologia.svg',
  },
]

export default function EspecialidadesCarrusel() {
  const [indice, setIndice] = useState(0)

  const total = DESTACES.length

  // Cambia automáticamente de especialidad cada 5 segundos.
  useEffect(() => {
    const intervalo = window.setInterval(() => {
      setIndice((actual) => (actual + 1) % total)
    }, AUTOPLAY_MS)

    // Limpia el intervalo cuando el componente se desmonta.
    return () => window.clearInterval(intervalo)
  }, [total])

  return (
    <section
      className="home-section carrusel"
      aria-labelledby="carrusel-titulo"
      aria-roledescription="carrusel"
    >
      <div className="home-section-header">
        <div>
          <p className="home-section-eyebrow">
            Especialidades destacadas
          </p>
          <h2 id="carrusel-titulo">
            Conocé nuestros servicios
          </h2>
        </div>

        <p className="home-section-subtitle">
          Recorré las especialidades disponibles antes de solicitar un turno.
        </p>
      </div>

      <div className="carrusel-viewport">
        <div
          className="carrusel-track"
          style={{
            transform: `translate3d(-${indice * 100}%, 0, 0)`,
          }}
        >
          {DESTACES.map((destacado, posicion) => {
            const activo = posicion === indice

            return (
              <article
                className="carrusel-tarjeta"
                key={destacado.id}
                role="group"
                aria-roledescription="diapositiva"
                aria-label={`${posicion + 1} de ${total}: ${destacado.nombre}`}
                aria-hidden={!activo}
                inert={!activo}
              >
                <img
                  className="carrusel-imagen"
                  src={destacado.imagen}
                  alt=""
                  loading="lazy"
                />

                <div className="carrusel-contenido">
                  <p className="carrusel-eyebrow">
                    {destacado.duracion}
                  </p>

                  <h3>{destacado.nombre}</h3>

                  <p>{destacado.detalle}</p>

                  <Link
                    className="home-quick-link"
                    to="/especialidades"
                    tabIndex={activo ? undefined : -1}
                  >
                    Ver especialidades
                  </Link>
                </div>
              </article>
            )
          })}
        </div>
      </div>

      {/* Indicadores de la diapositiva actual */}
      <div
        className="carrusel-controles"
        role="group"
        aria-label="Indicadores de especialidades"
      >
        <div className="carrusel-puntos">
          {DESTACES.map((destacado, posicion) => (
            <span
              key={destacado.id}
              className={`carrusel-punto${
                posicion === indice ? ' is-activo' : ''
              }`}
              aria-current={posicion === indice ? 'true' : undefined}
              aria-label={destacado.nombre}
            />
          ))}
        </div>
      </div>
    </section>
  )
}

import { useMemo, useState } from 'react'
import EspecialidadCard from '../../components/especialidades/EspecialidadCard.jsx'
import EspecialidadesFiltros from '../../components/especialidades/EspecialidadesFiltros.jsx'
import EspecialidadesCarrusel from '../../components/home/EspecialidadesCarrusel.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useAuth } from '../../context/AuthContext.js'
import { useEspecialidadesCatalogo } from '../../hooks/useEspecialidadesCatalogo.js'
import { filtrarEspecialidades } from '../../services/especialidadesService.js'

export default function EspecialidadesCatalogo() {
  const { rol } = useAuth()
  const { especialidades, cargando, error, recargar } =
    useEspecialidadesCatalogo()
  const [consulta, setConsulta] = useState('')

  const visibles = useMemo(
    () => filtrarEspecialidades(especialidades, consulta),
    [especialidades, consulta],
  )

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Equipos y especialidades</p>
        <h1>Equipos y especialidades</h1>
        <p className="page-subtitle">
          Conocé las especialidades activas del hospital, la duración estimada
          de sus turnos y cómo consultar información antes de reservar.
        </p>
      </header>

      <EspecialidadesCarrusel />

      {cargando && (
        <LoadingState mensaje="Cargando especialidades disponibles..." />
      )}

      {!cargando && error && (
        <Alert variant="error" title="No se pudo cargar el catálogo">
          {error}{' '}
          <button
            type="button"
            className="especialidades-button especialidades-button--ghost"
            onClick={recargar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && !error && (
        <>
          {especialidades.length === 0 ? (
            <Alert variant="info" title="Sin especialidades publicadas">
              Todavía no hay especialidades activas disponibles para consultar.
            </Alert>
          ) : (
            <>
              <EspecialidadesFiltros
                consulta={consulta}
                onChange={setConsulta}
                onLimpiar={() => setConsulta('')}
                total={especialidades.length}
                visibles={visibles.length}
              />

              {visibles.length === 0 ? (
                <Alert
                  variant="info"
                  title="Sin resultados para tu búsqueda"
                >
                  No encontramos especialidades que coincidan con “{consulta.trim()}”.
                  Probá con otro nombre o descripción.
                </Alert>
              ) : (
                <section
                  className="especialidades-grid"
                  aria-label="Catálogo de especialidades"
                >
                  {visibles.map((especialidad) => (
                    <EspecialidadCard
                      key={especialidad.id ?? especialidad.nombre}
                      especialidad={especialidad}
                      rol={rol}
                    />
                  ))}
                </section>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}

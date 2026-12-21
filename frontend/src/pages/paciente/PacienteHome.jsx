import { useRef } from 'react'
import { Link } from 'react-router'
import HospitalInfo from '../../components/home/HospitalInfo.jsx'
import HomeHero from '../../components/home/HomeHero.jsx'
import QuickAccessGrid from '../../components/home/QuickAccessGrid.jsx'
import StatsBanner from '../../components/home/StatsBanner.jsx'
import {
  ACCIONES_POR_ROL,
  HERO_POR_ROL,
} from '../../components/home/homeContent.js'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { ROLES, useAuth } from '../../context/AuthContext.js'
import { useEstadisticasHome } from '../../hooks/useEstadisticasHome.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import { useRevealOnScroll } from '../../hooks/useRevealOnScroll.js'
import {
  formatFecha,
  getNombreCompleto,
} from '../../services/perfilService.js'

export default function PacienteHome() {
  const { usuario, rol } = useAuth()
  const { perfil, cargando, error, recargar } = usePerfil()
  const {
    metricas,
    huboFallo,
    cargando: cargandoEstadisticas,
    error: errorEstadisticas,
    recargar: recargarEstadisticas,
  } = useEstadisticasHome({
    rol,
    perfilId: perfil?.pacienteId ?? null,
    esperando: cargando,
  })

  const pageRef = useRef(null)
  useRevealOnScroll(pageRef)

  const hero = HERO_POR_ROL[rol] ?? HERO_POR_ROL[ROLES.PACIENTE]
  const acciones = ACCIONES_POR_ROL[rol] ?? ACCIONES_POR_ROL[ROLES.PACIENTE]

  const nombre =
    getNombreCompleto(perfil) ||
    usuario?.nombreCompleto ||
    usuario?.email ||
    'paciente'

  return (
    <section className="page paciente-motion" ref={pageRef}>
      <HomeHero
        eyebrow={hero.eyebrow}
        nombre={nombre}
        subtitle={hero.subtitle}
        cta={hero.cta}
        secondary={hero.secondary}
      />

      {cargando && <LoadingState mensaje="Cargando tus datos..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudieron cargar tus datos">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && perfil && (
        <article className="page-card">
          <h2>Mis datos</h2>
          <div className="perfil-summary">
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">DNI</span>
              <span className="perfil-summary-value">{perfil.dni}</span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Fecha de nacimiento</span>
              <span className="perfil-summary-value">
                {formatFecha(perfil.fechaNacimiento)}
              </span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Obra social</span>
              <span className="perfil-summary-value">
                {perfil.obraSocial || 'Sin registrar'}
              </span>
            </div>
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">Teléfono</span>
              <span className="perfil-summary-value">
                {perfil.telefono || 'Sin registrar'}
              </span>
            </div>
          </div>
          <div className="perfil-card-actions">
            <Link className="perfil-link" to="/perfil">
              Editar mi perfil
            </Link>
          </div>
        </article>
      )}

      <StatsBanner
        rol={rol}
        metricas={metricas}
        cargando={cargandoEstadisticas}
        huboFallo={huboFallo}
        error={errorEstadisticas}
        onReintentar={recargarEstadisticas}
      />

      <QuickAccessGrid acciones={acciones} />
      <HospitalInfo />
    </section>
  )
}

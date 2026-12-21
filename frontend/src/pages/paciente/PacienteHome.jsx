
import { useRef } from 'react'
import { Link } from 'react-router'

import HospitalInfo from '../../components/home/HospitalInfo.jsx'
import HomeHero from '../../components/home/HomeHero.jsx'
import QuickAccessGrid from '../../components/home/QuickAccessGrid.jsx'
import StatsBanner from '../../components/home/StatsBanner.jsx'
import EspecialidadesCarrusel from '../../components/home/EspecialidadesCarrusel.jsx'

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
  // Obtenemos el usuario y su rol.
  const { usuario, rol } = useAuth()

  // Obtenemos los datos del perfil del paciente.
  const { perfil, cargando, error, recargar } = usePerfil()

  // Obtenemos las estadísticas del paciente.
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

  // Referencia al contenedor principal.
  const pageRef = useRef(null)

  // Activamos las animaciones al hacer scroll.
  useRevealOnScroll(pageRef)

  // Contenido correspondiente al paciente.
  const hero =
    HERO_POR_ROL[rol] ?? HERO_POR_ROL[ROLES.PACIENTE]

  const acciones =
    ACCIONES_POR_ROL[rol] ?? ACCIONES_POR_ROL[ROLES.PACIENTE]

  // Obtenemos el nombre del paciente.
  const nombre =
    getNombreCompleto(perfil) ||
    usuario?.nombreCompleto ||
    usuario?.email ||
    'paciente'

  return (
    <section
      className="page home-motion"
      ref={pageRef}
    >
      {/* Encabezado de bienvenida */}
      <HomeHero
        eyebrow={hero.eyebrow}
        nombre={nombre}
        subtitle={hero.subtitle}
        cta={hero.cta}
        secondary={hero.secondary}
      />

      {/* Estado de carga del perfil */}
      {cargando && (
        <LoadingState mensaje="Cargando tus datos..." />
      )}

      {/* Error al cargar el perfil */}
      {!cargando && error && (
        <Alert
          variant="error"
          title="No se pudieron cargar tus datos"
        >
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

      {/* Información personal del paciente */}
      {!cargando && perfil && (
        <article className="page-card">
          <h2>Mis datos</h2>

          <div className="perfil-summary">
            <div className="perfil-summary-item">
              <span className="perfil-summary-label">
                DNI
              </span>

              <span className="perfil-summary-value">
                {perfil.dni}
              </span>
            </div>

            <div className="perfil-summary-item">
              <span className="perfil-summary-label">
                Fecha de nacimiento
              </span>

              <span className="perfil-summary-value">
                {formatFecha(perfil.fechaNacimiento)}
              </span>
            </div>

            <div className="perfil-summary-item">
              <span className="perfil-summary-label">
                Obra social
              </span>

              <span className="perfil-summary-value">
                {perfil.obraSocial || 'Sin registrar'}
              </span>
            </div>

            <div className="perfil-summary-item">
              <span className="perfil-summary-label">
                Teléfono
              </span>

              <span className="perfil-summary-value">
                {perfil.telefono || 'Sin registrar'}
              </span>
            </div>
          </div>

          <div className="perfil-card-actions">
            <Link
              className="perfil-link"
              to="/perfil"
            >
              Editar mi perfil
            </Link>
          </div>
        </article>
      )}

      {/* Estadísticas del paciente */}
      <StatsBanner
        rol={rol}
        metricas={metricas}
        cargando={cargandoEstadisticas}
        huboFallo={huboFallo}
        error={errorEstadisticas}
        onReintentar={recargarEstadisticas}
      />

      {/* Carrusel automático de especialidades */}
      <EspecialidadesCarrusel />

      {/* Accesos rápidos */}
      <QuickAccessGrid acciones={acciones} />

      {/* Información del hospital */}
      <HospitalInfo />
    </section>
  )
}

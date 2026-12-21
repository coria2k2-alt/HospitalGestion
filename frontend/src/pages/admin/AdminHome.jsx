
import { useRef } from 'react'

import HospitalInfo from '../../components/home/HospitalInfo.jsx'
import HomeHero from '../../components/home/HomeHero.jsx'
import QuickAccessGrid from '../../components/home/QuickAccessGrid.jsx'
import StatsBanner from '../../components/home/StatsBanner.jsx'

import {
  ACCIONES_POR_ROL,
  HERO_POR_ROL,
} from '../../components/home/homeContent.js'

import { ROLES, useAuth } from '../../context/AuthContext.js'
import { useEstadisticasHome } from '../../hooks/useEstadisticasHome.js'
import { useRevealOnScroll } from '../../hooks/useRevealOnScroll.js'

export default function AdminHome() {
  // Obtenemos los datos del usuario y su rol.
  const { usuario, rol } = useAuth()

  // Obtenemos el contenido correspondiente al administrador.
  const hero =
    HERO_POR_ROL[rol] ?? HERO_POR_ROL[ROLES.ADMINISTRADOR]

  const acciones =
    ACCIONES_POR_ROL[rol] ?? ACCIONES_POR_ROL[ROLES.ADMINISTRADOR]

  // Obtenemos el nombre del usuario.
  const nombre =
    usuario?.nombreCompleto ||
    usuario?.email ||
    'administrador'

  // Obtenemos las estadísticas del panel.
  const {
    metricas,
    huboFallo,
    cargando: cargandoEstadisticas,
    error: errorEstadisticas,
    recargar: recargarEstadisticas,
  } = useEstadisticasHome({ rol })

  // Referencia al contenedor principal.
  const pageRef = useRef(null)

  // Activamos las animaciones cuando las secciones
  // aparecen al desplazarse por la página.
  useRevealOnScroll(pageRef)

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

      {/* Estadísticas generales */}
      <StatsBanner
        rol={rol}
        metricas={metricas}
        cargando={cargandoEstadisticas}
        huboFallo={huboFallo}
        error={errorEstadisticas}
        onReintentar={recargarEstadisticas}
      />

      {/* Accesos rápidos */}
      <QuickAccessGrid acciones={acciones} />

      {/* Información del hospital */}
      <HospitalInfo />
    </section>
  )
}

import HospitalInfo from '../../components/home/HospitalInfo.jsx'
import HomeHero from '../../components/home/HomeHero.jsx'
import QuickAccessGrid from '../../components/home/QuickAccessGrid.jsx'
import {
  ACCIONES_POR_ROL,
  HERO_POR_ROL,
} from '../../components/home/homeContent.js'
import { ROLES, useAuth } from '../../context/AuthContext.js'

export default function AdminHome() {
  const { usuario, rol } = useAuth()
  const hero = HERO_POR_ROL[rol] ?? HERO_POR_ROL[ROLES.ADMINISTRADOR]
  const acciones =
    ACCIONES_POR_ROL[rol] ?? ACCIONES_POR_ROL[ROLES.ADMINISTRADOR]
  const nombre = usuario?.nombreCompleto || usuario?.email || 'administrador'

  return (
    <section className="page">
      <HomeHero
        eyebrow={hero.eyebrow}
        nombre={nombre}
        subtitle={hero.subtitle}
        cta={hero.cta}
        secondary={hero.secondary}
      />

      <QuickAccessGrid acciones={acciones} />
      <HospitalInfo />
    </section>
  )
}

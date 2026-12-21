import {
  useCallback,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { ThemeContext } from './ThemeContext.js'
import {
  TEMA_CLARO,
  TEMA_OSCURO,
  guardarTema,
  leerTemaGuardado,
  resolverTemaInicial,
} from './themeStorage.js'

const TRANSICION_MS = 220

export function ThemeProvider({ children }) {
  const [tema, setTema] = useState(resolverTemaInicial)
  const [tieneEleccion, setTieneEleccion] = useState(
    () => leerTemaGuardado() !== null,
  )
  const temaAnterior = useRef(tema)

  useLayoutEffect(() => {
    const root = document.documentElement
    const cambio = temaAnterior.current !== tema

    root.dataset.theme = tema
    root.style.colorScheme = tema

    if (!cambio) return undefined

    temaAnterior.current = tema
    root.classList.add('theme-changing')
    const timeoutId = window.setTimeout(() => {
      root.classList.remove('theme-changing')
    }, TRANSICION_MS)

    return () => {
      window.clearTimeout(timeoutId)
      root.classList.remove('theme-changing')
    }
  }, [tema])

  useLayoutEffect(() => {
    if (tieneEleccion) return undefined

    const media = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!media) return undefined

    const alCambiar = (event) => {
      setTema(event.matches ? TEMA_OSCURO : TEMA_CLARO)
    }

    media.addEventListener?.('change', alCambiar)
    return () => media.removeEventListener?.('change', alCambiar)
  }, [tieneEleccion])

  const seleccionarTema = useCallback((siguiente) => {
    const valido = siguiente === TEMA_OSCURO ? TEMA_OSCURO : TEMA_CLARO
    guardarTema(valido)
    setTema(valido)
    setTieneEleccion(true)
  }, [])

  const alternarTema = useCallback(() => {
    const siguiente = tema === TEMA_OSCURO ? TEMA_CLARO : TEMA_OSCURO
    seleccionarTema(siguiente)
  }, [seleccionarTema, tema])

  const value = useMemo(
    () => ({
      tema,
      esOscuro: tema === TEMA_OSCURO,
      alternarTema,
      seleccionarTema,
      tieneEleccion,
    }),
    [tema, alternarTema, seleccionarTema, tieneEleccion],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

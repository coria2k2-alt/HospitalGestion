export const THEME_STORAGE_KEY = 'hg_theme'

export const TEMA_CLARO = 'light'
export const TEMA_OSCURO = 'dark'

export function leerTemaGuardado() {
  if (typeof window === 'undefined') return null

  try {
    const valor = window.localStorage.getItem(THEME_STORAGE_KEY)
    return valor === TEMA_OSCURO || valor === TEMA_CLARO ? valor : null
  } catch {
    return null
  }
}

export function sistemaPrefiereOscuro() {
  if (typeof window === 'undefined') return false

  return Boolean(
    window.matchMedia?.('(prefers-color-scheme: dark)').matches,
  )
}

export function resolverTemaInicial() {
  return (
    leerTemaGuardado() ??
    (sistemaPrefiereOscuro() ? TEMA_OSCURO : TEMA_CLARO)
  )
}

export function guardarTema(tema) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, tema)
  } catch {
    return
  }
}

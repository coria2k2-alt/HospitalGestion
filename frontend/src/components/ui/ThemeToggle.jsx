import { useTheme } from '../../context/ThemeContext.js'

function IconoClaro() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  )
}

function IconoOscuro() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
    </svg>
  )
}

export default function ThemeToggle({ className = '' }) {
  const { esOscuro, alternarTema } = useTheme()
  const etiqueta = esOscuro
    ? 'Activar tema claro'
    : 'Activar tema oscuro'

  return (
    <button
      type="button"
      className={`theme-toggle${className ? ` ${className}` : ''}`}
      onClick={alternarTema}
      aria-label={etiqueta}
      aria-pressed={esOscuro}
      title={etiqueta}
    >
      <span className="theme-toggle-icon" aria-hidden="true">
        {esOscuro ? <IconoClaro /> : <IconoOscuro />}
      </span>
      <span className="theme-toggle-label" aria-hidden="true">
        {esOscuro ? 'Claro' : 'Oscuro'}
      </span>
    </button>
  )
}

import { useEffect, useId } from 'react'

export default function Modal({
  titulo,
  onClose,
  children,
  footer,
  ancho = 'normal',
  cerrable = true,
}) {
  const tituloId = useId()

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && cerrable) {
        onClose?.()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [cerrable, onClose])

  const handleBackdropMouseDown = (event) => {
    if (event.target === event.currentTarget && cerrable) {
      onClose?.()
    }
  }

  return (
    <div
      className="clinica-modal-backdrop"
      role="presentation"
      onMouseDown={handleBackdropMouseDown}
    >
      <div
        className={`clinica-modal clinica-modal--${ancho}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
      >
        <header className="clinica-modal-header">
          <h2 id={tituloId}>{titulo}</h2>
          <button
            type="button"
            className="clinica-modal-close"
            onClick={onClose}
            disabled={!cerrable}
            aria-label="Cerrar"
          >
            ×
          </button>
        </header>

        <div className="clinica-modal-body">{children}</div>

        {footer && <footer className="clinica-modal-footer">{footer}</footer>}
      </div>
    </div>
  )
}

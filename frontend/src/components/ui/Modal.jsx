import { useEffect, useId, useRef } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

function getFocusableElements(container) {
  if (!container) {
    return []
  }

  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) => element.getClientRects().length > 0,
  )
}

export default function Modal({
  titulo,
  onClose,
  children,
  footer,
  ancho = 'normal',
  cerrable = true,
}) {
  const tituloId = useId()
  const dialogRef = useRef(null)
  const previousFocusRef = useRef(null)

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    previousFocusRef.current = previousFocus

    const dialog = dialogRef.current
    if (dialog) {
      const body = dialog.querySelector('.clinica-modal-body')
      const bodyFocusables = getFocusableElements(body)
      const dialogFocusables = getFocusableElements(dialog)
      const target = bodyFocusables[0] ?? dialogFocusables[0] ?? dialog
      target.focus()
    }

    return () => {
      const elementToRestore = previousFocusRef.current
      previousFocusRef.current = null

      if (elementToRestore?.isConnected) {
        elementToRestore.focus()
      }
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape' && cerrable) {
        event.preventDefault()
        onClose?.()
        return
      }

      if (event.key !== 'Tab') {
        return
      }

      const dialog = dialogRef.current
      if (!dialog) {
        return
      }

      const focusables = getFocusableElements(dialog)
      if (focusables.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (event.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          event.preventDefault()
          last.focus()
        }
        return
      }

      if (active === last || !dialog.contains(active)) {
        event.preventDefault()
        first.focus()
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
        ref={dialogRef}
        className={`clinica-modal clinica-modal--${ancho}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={tituloId}
        tabIndex={-1}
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

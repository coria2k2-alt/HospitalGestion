import { useEffect } from 'react'

const SELECTOR = '.home-hero, .page-card, .home-stats, .home-section'

export function useRevealOnScroll(rootRef) {
  useEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const targets = Array.from(root.children).filter((child) =>
      child.matches(SELECTOR),
    )
    if (targets.length === 0) return undefined

    const revelarTodos = (elementos) => {
      elementos.forEach((elemento) => elemento.classList.add('is-revealed'))
    }

    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (media?.matches || typeof window.IntersectionObserver !== 'function') {
      revelarTodos(targets)
      return undefined
    }

    const observer = new window.IntersectionObserver(
      (entries, instancia) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-revealed')
          instancia.unobserve(entry.target)
        })
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' },
    )

    const alCambiarPreferencia = (event) => {
      if (!event.matches) return
      revelarTodos(targets)
      observer.disconnect()
    }

    media?.addEventListener?.('change', alCambiarPreferencia)
    targets.forEach((target) => observer.observe(target))

    return () => {
      media?.removeEventListener?.('change', alCambiarPreferencia)
      observer.disconnect()
    }
  }, [rootRef])
}

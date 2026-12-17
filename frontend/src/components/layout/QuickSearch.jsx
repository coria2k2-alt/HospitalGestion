import { useCallback, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { useDismissible } from '../../hooks/useDismissible.js'
import { buscarEnIndice } from '../../services/navigationSearch.js'
import { getIndiceBusqueda } from './navigation.js'

export default function QuickSearch({ rol, onNavigate }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const inputId = useId()
  const listboxId = useId()
  const [consulta, setConsulta] = useState('')
  const [abierto, setAbierto] = useState(false)
  const [indiceActivo, setIndiceActivo] = useState(-1)

  const indice = useMemo(() => getIndiceBusqueda(rol), [rol])
  const resultados = useMemo(
    () => buscarEnIndice(consulta, indice),
    [consulta, indice],
  )

  const cerrar = useCallback(() => {
    setAbierto(false)
    setIndiceActivo(-1)
    setConsulta('')
  }, [])

  const containerRef = useDismissible(abierto, cerrar)
  const panelVisible = abierto && consulta.trim().length > 0
  const indiceResaltado =
    resultados.length > 0
      ? Math.min(indiceActivo, resultados.length - 1)
      : -1

  function optionId(index) {
    return `${listboxId}-opt-${index}`
  }

  function irA(resultado) {
    if (!resultado?.to) {
      return
    }

    cerrar()
    onNavigate?.()
    navigate(resultado.to)
  }

  function handleChange(event) {
    const valor = event.target.value
    setConsulta(valor)
    setIndiceActivo(-1)
    setAbierto(valor.trim().length > 0)
  }

  function handleFocus() {
    if (consulta.trim().length > 0) {
      setAbierto(true)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      if (!abierto && consulta.length === 0) {
        return
      }

      event.preventDefault()
      event.stopPropagation()
      cerrar()
      inputRef.current?.focus()
      return
    }

    if (event.key === 'ArrowDown') {
      if (resultados.length === 0) {
        return
      }

      event.preventDefault()

      if (!abierto) {
        setAbierto(true)
        setIndiceActivo(0)
        return
      }

      setIndiceActivo((actual) => {
        const valido = actual < 0 || actual >= resultados.length ? -1 : actual
        return (valido + 1) % resultados.length
      })
      return
    }

    if (event.key === 'ArrowUp') {
      if (resultados.length === 0) {
        return
      }

      event.preventDefault()

      if (!abierto) {
        setAbierto(true)
        setIndiceActivo(resultados.length - 1)
        return
      }

      setIndiceActivo((actual) => {
        const valido = actual < 0 || actual >= resultados.length ? 0 : actual
        return (valido - 1 + resultados.length) % resultados.length
      })
    }
  }

  function handleSubmit(event) {
    event.preventDefault()

    if (resultados.length === 0) {
      return
    }

    irA(resultados[indiceResaltado] ?? resultados[0])
  }

  return (
    <form
      ref={containerRef}
      role="search"
      className="quick-search"
      onSubmit={handleSubmit}
    >
      <label htmlFor={inputId} className="sr-only">
        Búsqueda rápida
      </label>
      <input
        ref={inputRef}
        id={inputId}
        className="quick-search-input"
        type="search"
        role="combobox"
        aria-expanded={panelVisible}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          indiceResaltado >= 0 ? optionId(indiceResaltado) : undefined
        }
        autoComplete="off"
        spellCheck="false"
        placeholder="Buscar sección o acción..."
        value={consulta}
        onChange={handleChange}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
      />

      {panelVisible && (
        <div className="quick-search-panel">
          {resultados.length > 0 ? (
            <ul
              id={listboxId}
              role="listbox"
              aria-label="Sugerencias de navegación"
              className="quick-search-list"
            >
              {resultados.map((resultado, index) => (
                <li
                  key={`${resultado.section}-${resultado.to}`}
                  id={optionId(index)}
                  role="option"
                  aria-selected={index === indiceResaltado}
                  className={`quick-search-option${
                    index === indiceResaltado ? ' is-active' : ''
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setIndiceActivo(index)}
                  onClick={() => irA(resultado)}
                >
                  <span className="quick-search-option-label">
                    {resultado.label}
                  </span>
                  <span className="quick-search-option-section">
                    {resultado.section}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="quick-search-empty" role="status">
              Sin resultados para “{consulta.trim()}”.
            </p>
          )}
        </div>
      )}
    </form>
  )
}

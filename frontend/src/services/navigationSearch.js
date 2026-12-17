export function normalizarTexto(texto) {
  return String(texto ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function buscarEnIndice(consulta, indice = [], limite = 6) {
  const terminos = normalizarTexto(consulta).split(/\s+/).filter(Boolean)

  if (terminos.length === 0) {
    return []
  }

  const resultados = []

  for (const item of indice) {
    const etiqueta = normalizarTexto(item.label)
    const seccion = normalizarTexto(item.section)
    const palabras = normalizarTexto((item.keywords ?? []).join(' '))
    const texto = `${etiqueta} ${seccion} ${palabras}`

    if (!terminos.every((termino) => texto.includes(termino))) {
      continue
    }

    let puntaje = 0

    for (const termino of terminos) {
      if (etiqueta === termino) {
        puntaje += 100
      } else if (etiqueta.startsWith(termino)) {
        puntaje += 60
      } else if (etiqueta.includes(termino)) {
        puntaje += 40
      } else if (palabras.includes(termino)) {
        puntaje += 25
      } else if (seccion.includes(termino)) {
        puntaje += 10
      }
    }

    resultados.push({ ...item, puntaje })
  }

  resultados.sort(
    (a, b) => b.puntaje - a.puntaje || a.label.localeCompare(b.label, 'es'),
  )

  return resultados.slice(0, limite)
}

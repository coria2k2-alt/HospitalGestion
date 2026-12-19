const solicitudesEnVuelo = new Map()

function crearErrorAborto() {
  if (typeof DOMException !== 'undefined') {
    return new DOMException('La solicitud fue cancelada.', 'AbortError')
  }

  const error = new Error('La solicitud fue cancelada.')
  error.name = 'AbortError'
  return error
}

export function invalidarEnVuelo(prefijo) {
  const prefijos = Array.isArray(prefijo) ? prefijo : [prefijo]

  for (const clave of Array.from(solicitudesEnVuelo.keys())) {
    if (prefijos.some((valor) => clave.startsWith(valor))) {
      solicitudesEnVuelo.delete(clave)
    }
  }
}

export function dedupeGet(clave, ejecutar, { signal } = {}) {
  if (signal?.aborted) {
    return Promise.reject(crearErrorAborto())
  }

  let solicitud = solicitudesEnVuelo.get(clave)

  if (!solicitud) {
    const nuevaSolicitud = Promise.resolve().then(ejecutar)
    solicitud = nuevaSolicitud.finally(() => {
      if (solicitudesEnVuelo.get(clave) === solicitud) {
        solicitudesEnVuelo.delete(clave)
      }
    })
    solicitudesEnVuelo.set(clave, solicitud)
  }

  if (!signal) {
    return solicitud
  }

  return new Promise((resolve, reject) => {
    let finalizada = false

    function limpiar() {
      finalizada = true
      signal.removeEventListener('abort', alAbortar)
    }

    function alAbortar() {
      if (finalizada) {
        return
      }

      limpiar()
      reject(crearErrorAborto())
    }

    signal.addEventListener('abort', alAbortar, { once: true })

    if (signal.aborted) {
      alAbortar()
    }

    solicitud.then(
      (valor) => {
        if (finalizada) {
          return
        }

        limpiar()
        resolve(valor)
      },
      (error) => {
        if (finalizada) {
          return
        }

        limpiar()
        reject(error)
      },
    )
  })
}

import { useCallback, useState } from 'react'

export function useRefrescoManual() {
  const [recarga, setRecarga] = useState(0)
  const [actualizando, setActualizando] = useState(false)
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null)

  const solicitar = useCallback(() => {
    setActualizando(true)
    setRecarga((actual) => actual + 1)
  }, [])

  const finalizar = useCallback((exito = false) => {
    setActualizando(false)

    if (exito) {
      setUltimaActualizacion(new Date())
    }
  }, [])

  return {
    recarga,
    actualizando,
    ultimaActualizacion,
    solicitar,
    finalizar,
  }
}

export default useRefrescoManual

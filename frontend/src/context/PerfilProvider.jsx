import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from './AuthContext.js'
import { PerfilContext } from './PerfilContext.js'
import { isAbortError } from '../services/api.js'
import { obtenerPerfil } from '../services/perfilService.js'

const ESTADO_INICIAL = {
  token: null,
  perfil: null,
  cargando: false,
  error: '',
}

export function PerfilProvider({ children }) {
  const { token, actualizarUsuarioSesion } = useAuth()
  const [estado, setEstado] = useState(ESTADO_INICIAL)
  const [version, setVersion] = useState(0)
  const [recarga, setRecarga] = useState(0)
  const solicitudRef = useRef({ token: null, controller: null, promise: null })

  useEffect(() => {
    if (!token) {
      solicitudRef.current.controller?.abort()
      solicitudRef.current = { token: null, controller: null, promise: null }
      return
    }

    const actual = solicitudRef.current

    if (actual.token === token && actual.promise) {
      return
    }

    actual.controller?.abort()

    const controller = new AbortController()
    const promise = obtenerPerfil({ signal: controller.signal })
    solicitudRef.current = { token, controller, promise }

    promise
      .then((data) => {
        if (controller.signal.aborted) {
          return
        }

        setEstado({
          token,
          perfil: data,
          cargando: false,
          error: '',
        })
        setVersion((actualVersion) => actualVersion + 1)
        actualizarUsuarioSesion({
          email: data.email,
          nombreCompleto: `${data.nombre ?? ''} ${data.apellido ?? ''}`.trim(),
        })
      })
      .catch((requestError) => {
        if (controller.signal.aborted || isAbortError(requestError)) {
          return
        }

        setEstado((actual) => ({
          token,
          perfil: actual.token === token ? actual.perfil : null,
          cargando: false,
          error: requestError?.message || 'No se pudo cargar el perfil.',
        }))
      })
      .finally(() => {
        if (solicitudRef.current.promise === promise) {
          solicitudRef.current = {
            token: null,
            controller: null,
            promise: null,
          }
        }
      })
  }, [token, recarga, actualizarUsuarioSesion])

  const recargar = useCallback(() => {
    setEstado((actual) =>
      actual.token === token
        ? { ...actual, cargando: true, error: '' }
        : actual,
    )
    setRecarga((actual) => actual + 1)
  }, [token])

  const setPerfil = useCallback(
    (nuevoPerfil) => {
      setEstado((actual) =>
        actual.token === token
          ? { ...actual, perfil: nuevoPerfil, cargando: false, error: '' }
          : actual,
      )
    },
    [token],
  )

  const coincide = estado.token === token
  const perfil = coincide ? estado.perfil : null
  const error = coincide ? estado.error : ''
  const cargando = Boolean(token) && (!coincide || estado.cargando)

  const value = useMemo(
    () => ({
      perfil,
      cargando,
      error,
      recargar,
      setPerfil,
      version,
    }),
    [perfil, cargando, error, recargar, setPerfil, version],
  )

  return (
    <PerfilContext.Provider value={value}>{children}</PerfilContext.Provider>
  )
}

export default PerfilProvider

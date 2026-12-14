import { useState } from 'react'
import PerfilFormulario from '../../components/perfil/PerfilFormulario.jsx'
import Alert from '../../components/ui/Alert.jsx'
import LoadingState from '../../components/ui/LoadingState.jsx'
import { useAuth } from '../../context/AuthContext.js'
import { usePerfil } from '../../hooks/usePerfil.js'
import {
  actualizarPerfil,
  getNombreCompleto,
} from '../../services/perfilService.js'
import { getRoleLabel } from '../../services/usuariosService.js'

export default function Perfil() {
  const { usuario, actualizarUsuarioSesion } = useAuth()
  const { perfil, cargando, error, recargar, setPerfil, version } =
    usePerfil()
  const [exito, setExito] = useState('')

  const nombre =
    getNombreCompleto(perfil) ||
    usuario?.nombreCompleto ||
    usuario?.email ||
    'usuario'
  const rolVisible = getRoleLabel(perfil?.rolNombre) || usuario?.rol || ''

  async function handleGuardar(payload) {
    setExito('')

    const actualizado = await actualizarPerfil(payload)

    setPerfil(actualizado)
    actualizarUsuarioSesion({
      email: actualizado.email,
      nombreCompleto: getNombreCompleto(actualizado),
    })
    setExito('Perfil actualizado correctamente.')

    return actualizado
  }

  return (
    <section className="page">
      <header className="page-header">
        <p className="page-eyebrow">Mi cuenta</p>
        <h1>Mi perfil</h1>
        <p className="page-subtitle">
          Hola, {nombre}. Consultá y actualizá los datos de tu cuenta
          {rolVisible ? ` (${rolVisible})` : ''}.
        </p>
      </header>

      {exito && (
        <Alert variant="success" title="Cambios guardados">
          {exito}
        </Alert>
      )}

      {cargando && <LoadingState mensaje="Cargando tu perfil..." />}

      {!cargando && error && (
        <Alert variant="error" title="No se pudo cargar tu perfil">
          {error}{' '}
          <button
            type="button"
            className="perfil-link-button"
            onClick={recargar}
          >
            Reintentar
          </button>
        </Alert>
      )}

      {!cargando && perfil && (
        <div className="perfil-card">
          <PerfilFormulario
            key={version}
            perfil={perfil}
            onGuardar={handleGuardar}
          />
        </div>
      )}
    </section>
  )
}

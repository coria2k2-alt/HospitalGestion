import { Link, useNavigate } from 'react-router'
import UsuarioFormulario from '../../components/admin/UsuarioFormulario.jsx'
import { crearUsuario } from '../../services/usuariosService.js'

export default function AdminUsuarioNuevo() {
  const navigate = useNavigate()

  async function handleGuardar(payload) {
    await crearUsuario(payload)
    navigate('/admin/usuarios', {
      state: { exito: 'Usuario creado correctamente.' },
    })
  }

  return (
    <section className="page">
      <header className="page-header">
        <Link className="admin-back-link" to="/admin/usuarios">
          ← Volver al listado
        </Link>
        <p className="page-eyebrow">Administración</p>
        <h1>Nuevo usuario</h1>
        <p className="page-subtitle">
          Creá una cuenta de Administrador o Médico. Los pacientes se registran
          desde la pantalla pública.
        </p>
      </header>

      <div className="admin-form-card">
        <UsuarioFormulario
          modo="crear"
          onGuardar={handleGuardar}
          onCancelar={() => navigate('/admin/usuarios')}
        />
      </div>
    </section>
  )
}

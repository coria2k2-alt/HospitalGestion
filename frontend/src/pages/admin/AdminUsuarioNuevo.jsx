import { Link, useNavigate, useSearchParams } from 'react-router'
import UsuarioFormulario from '../../components/admin/UsuarioFormulario.jsx'
import { ROLE_IDS, crearUsuario } from '../../services/usuariosService.js'

export default function AdminUsuarioNuevo() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const esAltaMedico = searchParams.get('rol') === 'Medico'
  const destino = esAltaMedico ? '/admin/medicos' : '/admin/usuarios'

  async function handleGuardar(payload) {
    await crearUsuario(payload)
    const esMedicoCreado = Number(payload.rolId) === ROLE_IDS.Medico

    navigate(esMedicoCreado ? '/admin/medicos' : '/admin/usuarios', {
      state: {
        exito: esMedicoCreado
          ? 'Médico creado correctamente con su especialidad asignada. Ya podés configurar su agenda.'
          : 'Usuario creado correctamente.',
      },
    })
  }

  return (
    <section className="page">
      <header className="page-header">
        <Link className="admin-back-link" to={destino}>
          ← Volver al listado
        </Link>
        <p className="page-eyebrow">Administración</p>
        <h1>{esAltaMedico ? 'Nuevo médico' : 'Nuevo usuario'}</h1>
        <p className="page-subtitle">
          {esAltaMedico
            ? 'Creá la cuenta del profesional con su matrícula, especialidad y teléfono de contacto. Después podrás cargar su agenda.'
            : 'Creá una cuenta de Administrador o Médico. Los pacientes se registran desde la pantalla pública.'}
        </p>
      </header>

      <div className="admin-form-card">
        <UsuarioFormulario
          modo="crear"
          rolInicial={esAltaMedico ? 'Medico' : null}
          onGuardar={handleGuardar}
          onCancelar={() => navigate(destino)}
        />
      </div>
    </section>
  )
}

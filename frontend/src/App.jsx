import { Route, Routes } from 'react-router'
import AppLayout from './components/layout/AppLayout.jsx'
import GuestOnly from './components/routing/GuestOnly.jsx'
import RequireAuth from './components/routing/RequireAuth.jsx'
import RequireRole from './components/routing/RequireRole.jsx'
import { ROLES } from './context/AuthContext.js'
import AdminAgendas from './pages/admin/AdminAgendas.jsx'
import AdminConsultorios from './pages/admin/AdminConsultorios.jsx'
import AdminEspecialidades from './pages/admin/AdminEspecialidades.jsx'
import AdminHome from './pages/admin/AdminHome.jsx'
import AdminMedicos from './pages/admin/AdminMedicos.jsx'
import AdminUsuarioEditar from './pages/admin/AdminUsuarioEditar.jsx'
import AdminUsuarioNuevo from './pages/admin/AdminUsuarioNuevo.jsx'
import AdminUsuarios from './pages/admin/AdminUsuarios.jsx'
import EspecialidadesCatalogo from './pages/especialidades/EspecialidadesCatalogo.jsx'
import HomeRedirect from './pages/HomeRedirect.jsx'
import Login from './pages/Login.jsx'
import MedicoAgenda from './pages/medico/MedicoAgenda.jsx'
import MedicoAtencionDetalle from './pages/medico/MedicoAtencionDetalle.jsx'
import MedicoAtenciones from './pages/medico/MedicoAtenciones.jsx'
import MedicoHistoriaClinica from './pages/medico/MedicoHistoriaClinica.jsx'
import MedicoRecetas from './pages/medico/MedicoRecetas.jsx'
import MedicoHome from './pages/medico/MedicoHome.jsx'
import NotFound from './pages/NotFound.jsx'
import PacienteHistorial from './pages/paciente/PacienteHistorial.jsx'
import PacienteHome from './pages/paciente/PacienteHome.jsx'
import PacienteRecetas from './pages/paciente/PacienteRecetas.jsx'
import PacienteTurnos from './pages/paciente/PacienteTurnos.jsx'
import PacienteTurnosNuevo from './pages/paciente/PacienteTurnosNuevo.jsx'
import Perfil from './pages/perfil/Perfil.jsx'
import Register from './pages/Register.jsx'

function App() {
  return (
    <Routes>
      <Route element={<GuestOnly />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomeRedirect />} />
          <Route path="perfil" element={<Perfil />} />
          <Route
            path="especialidades"
            element={<EspecialidadesCatalogo />}
          />

          <Route
            element={<RequireRole allowedRoles={[ROLES.ADMINISTRADOR]} />}
          >
            <Route path="admin" element={<AdminHome />} />
            <Route path="admin/medicos" element={<AdminMedicos />} />
            <Route
              path="admin/especialidades"
              element={<AdminEspecialidades />}
            />
            <Route
              path="admin/consultorios"
              element={<AdminConsultorios />}
            />
            <Route path="admin/agendas" element={<AdminAgendas />} />
            <Route path="admin/usuarios" element={<AdminUsuarios />} />
            <Route path="admin/usuarios/nuevo" element={<AdminUsuarioNuevo />} />
            <Route
              path="admin/usuarios/:id/editar"
              element={<AdminUsuarioEditar />}
            />
          </Route>

          <Route element={<RequireRole allowedRoles={[ROLES.MEDICO]} />}>
            <Route path="medico" element={<MedicoHome />} />
            <Route path="medico/agenda" element={<MedicoAgenda />} />
            <Route path="medico/atenciones" element={<MedicoAtenciones />} />
            <Route
              path="medico/atenciones/:id"
              element={<MedicoAtencionDetalle />}
            />
            <Route
              path="medico/historia-clinica"
              element={<MedicoHistoriaClinica />}
            />
            <Route path="medico/recetas" element={<MedicoRecetas />} />
          </Route>

          <Route element={<RequireRole allowedRoles={[ROLES.PACIENTE]} />}>
            <Route path="paciente" element={<PacienteHome />} />
            <Route path="paciente/turnos" element={<PacienteTurnos />} />
            <Route
              path="paciente/turnos/nuevo"
              element={<PacienteTurnosNuevo />}
            />
            <Route path="paciente/historial" element={<PacienteHistorial />} />
            <Route path="paciente/recetas" element={<PacienteRecetas />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App

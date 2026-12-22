using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class UsuarioServiceTests
{
    private static (UsuarioService Servicio, InMemoryUsuarioRepository Usuarios, InMemoryRolRepository Roles)
        CrearServicio(params Usuario[] usuarios)
    {
        var roles = new InMemoryRolRepository(
            DatosPrueba.RolAdministrador(),
            DatosPrueba.RolMedico(),
            DatosPrueba.RolPaciente());
        var usuariosRepo = new InMemoryUsuarioRepository(usuarios);
        var especialidades = new InMemoryEspecialidadRepository(
            DatosPrueba.Especialidad(1, "Clínica Médica"),
            DatosPrueba.Especialidad(2, "Cardiología"),
            DatosPrueba.Especialidad(3, "Pediatría", activa: false));
        var servicio = new UsuarioService(
            usuariosRepo,
            roles,
            new FakePasswordHasher(),
            especialidades);
        return (servicio, usuariosRepo, roles);
    }

    private static CrearUsuarioRequestDto CrearAdminRequest() => new()
    {
        Nombre = "Admin",
        Apellido = "Nuevo",
        Email = " admin.nuevo@hospital.local ",
        Dni = " 30111222 ",
        Password = "Password123",
        RolId = 1,
        Cargo = " Jefe de Área "
    };

    private static CrearUsuarioRequestDto CrearMedicoRequest() => new()
    {
        Nombre = "Dr",
        Apellido = "Nuevo",
        Email = "medico.nuevo@hospital.local",
        Dni = "30222333",
        Password = "Password123",
        RolId = 2,
        Matricula = " MAT-999 ",
        TelefonoContacto = " 1144445555 ",
        EspecialidadId = 1
    };

    private static ActualizarUsuarioRequestDto ActualizarRequest(EstadoUsuario estado = EstadoUsuario.Activo) => new()
    {
        Nombre = "Nombre Editado",
        Apellido = "Apellido Editado",
        Email = "editado@hospital.local",
        Dni = "30999888",
        Estado = estado
    };

    [Fact]
    public async Task ObtenerTodosAsync_FiltraPorRolEstadoYBusqueda()
    {
        var admin = DatosPrueba.Usuario(1, DatosPrueba.RolAdministrador(), "Ana", "Admin", "ana.admin@hospital.local");
        var medico = DatosPrueba.Usuario(2, DatosPrueba.RolMedico(), "Juan", "Médico", "juan.medico@hospital.local", estado: EstadoUsuario.Inactivo);
        var paciente = DatosPrueba.Usuario(3, DatosPrueba.RolPaciente(), "Carla", "Paciente", "carla.paciente@hospital.local");
        var (servicio, _, _) = CrearServicio(admin, medico, paciente);

        var porRol = await servicio.ObtenerTodosAsync(rol: "Medico");
        var porEstado = await servicio.ObtenerTodosAsync(estado: EstadoUsuario.Inactivo);
        var porBusqueda = await servicio.ObtenerTodosAsync(busqueda: "carla");

        Assert.Equal("Juan", Assert.Single(porRol).Nombre);
        Assert.Equal("Juan", Assert.Single(porEstado).Nombre);
        Assert.Equal("Carla", Assert.Single(porBusqueda).Nombre);
        Assert.Equal("Paciente", Assert.Single(porBusqueda).RolNombre);
    }

    [Fact]
    public async Task ObtenerTodosAsync_EstadoInvalido_LanzaValidation()
    {
        var (servicio, _, _) = CrearServicio();

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerTodosAsync(estado: (EstadoUsuario)99));
    }

    [Fact]
    public async Task ObtenerPorIdAsync_Inexistente_LanzaNotFound()
    {
        var (servicio, _, _) = CrearServicio();

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.ObtenerPorIdAsync(99));
    }

    [Fact]
    public async Task ObtenerPerfilAsync_IncluyeDatosDelPerfilPorRol()
    {
        var paciente = DatosPrueba.Paciente(5, 6, DatosPrueba.RolPaciente());
        var (servicio, _, _) = CrearServicio(paciente.Usuario);

        var perfil = await servicio.ObtenerPerfilAsync(6);

        Assert.Equal(5, perfil.PacienteId);
        Assert.Equal("Paciente", perfil.RolNombre);
        Assert.Equal("Obra", perfil.ObraSocial);
        Assert.Equal("Calle 123", perfil.Direccion);
    }

    [Fact]
    public async Task ObtenerPerfilAsync_MedicoConEspecialidad_ExponeEspecialidadPrincipal()
    {
        var medico = DatosPrueba.Medico(2, 4, DatosPrueba.RolMedico());
        medico.EspecialidadId = 2;
        medico.Especialidad = DatosPrueba.Especialidad(2, "Cardiología");
        var (servicio, _, _) = CrearServicio(medico.Usuario);

        var perfil = await servicio.ObtenerPerfilAsync(4);

        Assert.Equal(2, perfil.MedicoId);
        Assert.Equal(2, perfil.EspecialidadId);
        Assert.Equal("Cardiología", perfil.EspecialidadNombre);
    }

    [Fact]
    public async Task ObtenerPerfilAsync_MedicoLegacySinEspecialidad_DevuelveCamposNulos()
    {
        var medico = DatosPrueba.Medico(2, 4, DatosPrueba.RolMedico());
        var (servicio, _, _) = CrearServicio(medico.Usuario);

        var perfil = await servicio.ObtenerPerfilAsync(4);

        Assert.Equal(2, perfil.MedicoId);
        Assert.Null(perfil.EspecialidadId);
        Assert.Null(perfil.EspecialidadNombre);
    }

    [Fact]
    public async Task CrearAsync_AdministradorConCargo_CreaPerfilYHasheaPassword()
    {
        var (servicio, usuarios, _) = CrearServicio();

        var dto = await servicio.CrearAsync(CrearAdminRequest());

        Assert.Equal("Administrador", dto.RolNombre);
        Assert.Equal("admin.nuevo@hospital.local", dto.Email);
        var usuario = Assert.Single(usuarios.Usuarios);
        Assert.Equal("hash:Password123", usuario.PasswordHash);
        Assert.NotNull(usuario.Administrador);
        Assert.Equal("Jefe de Área", usuario.Administrador!.Cargo);
    }

    [Fact]
    public async Task CrearAsync_MedicoConMatricula_CreaPerfilMedico()
    {
        var (servicio, usuarios, _) = CrearServicio();

        var dto = await servicio.CrearAsync(CrearMedicoRequest());

        Assert.Equal("Medico", dto.RolNombre);
        var usuario = Assert.Single(usuarios.Usuarios);
        Assert.NotNull(usuario.Medico);
        Assert.Equal("MAT-999", usuario.Medico!.Matricula);
        Assert.Equal("1144445555", usuario.Medico.TelefonoContacto);
        Assert.Equal(1, usuario.Medico.EspecialidadId);
        Assert.Equal("Clínica Médica", usuario.Medico.Especialidad?.Nombre);
        Assert.Equal(1, dto.EspecialidadId);
        Assert.Equal("Clínica Médica", dto.EspecialidadNombre);
    }

    [Fact]
    public async Task CrearAsync_MedicoSinEspecialidad_LanzaValidation()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearMedicoRequest();
        request.EspecialidadId = null;

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_MedicoConEspecialidadInexistente_LanzaNotFound()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearMedicoRequest();
        request.EspecialidadId = 99;

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_MedicoConEspecialidadInactiva_LanzaValidation()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearMedicoRequest();
        request.EspecialidadId = 3;

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_AdministradorSinCargo_LanzaValidation()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearAdminRequest();
        request.Cargo = " ";

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_MedicoSinMatricula_LanzaValidation()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearMedicoRequest();
        request.Matricula = "";

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_RolPaciente_LanzaValidation()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearAdminRequest();
        request.RolId = 3;
        request.Cargo = null;

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_RolInexistente_LanzaNotFound()
    {
        var (servicio, _, _) = CrearServicio();
        var request = CrearAdminRequest();
        request.RolId = 99;

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.CrearAsync(request));
    }

    [Fact]
    public async Task CrearAsync_DuplicadosYPasswordCorta_LanzanExcepciones()
    {
        var existente = DatosPrueba.Usuario(1, DatosPrueba.RolAdministrador(), email: "admin.nuevo@hospital.local", dni: "30111222");
        var (servicio, _, _) = CrearServicio(existente);

        await Assert.ThrowsAsync<ConflictException>(() => servicio.CrearAsync(CrearAdminRequest()));

        var (servicioDni, _, _) = CrearServicio(
            DatosPrueba.Usuario(2, DatosPrueba.RolAdministrador(), email: "otro@hospital.local", dni: "30111222"));
        await Assert.ThrowsAsync<ConflictException>(() => servicioDni.CrearAsync(CrearAdminRequest()));

        var (servicioPassword, _, _) = CrearServicio();
        var request = CrearAdminRequest();
        request.Password = "1234567";
        await Assert.ThrowsAsync<ValidationException>(() => servicioPassword.CrearAsync(request));
    }

    [Fact]
    public async Task ActualizarAsync_DatosValidos_ActualizaUsuarioYPerfil()
    {
        var rol = DatosPrueba.RolMedico();
        var usuario = DatosPrueba.Usuario(4, rol, email: "medico@hospital.local", dni: "30123456");
        usuario.Medico = new Medico { Id = 2, UsuarioId = 4, Matricula = "MAT-1", TelefonoContacto = "111" };
        var (servicio, _, _) = CrearServicio(usuario);
        var request = ActualizarRequest(EstadoUsuario.Inactivo);
        request.Matricula = " MAT-2 ";

        var dto = await servicio.ActualizarAsync(4, request);

        Assert.Equal("Nombre Editado", dto.Nombre);
        Assert.Equal("editado@hospital.local", dto.Email);
        Assert.Equal(EstadoUsuario.Inactivo, dto.Estado);
        Assert.Equal("Medico", dto.RolNombre);
        Assert.Equal("MAT-2", usuario.Medico!.Matricula);
    }

    [Fact]
    public async Task ActualizarAsync_MedicoActualizaMatriculaYEspecialidad()
    {
        var rol = DatosPrueba.RolMedico();
        var usuario = DatosPrueba.Usuario(4, rol, email: "medico@hospital.local", dni: "30123456");
        usuario.Medico = new Medico { Id = 2, UsuarioId = 4, Matricula = "MAT-1", TelefonoContacto = "111" };
        var (servicio, _, _) = CrearServicio(usuario);
        var request = ActualizarRequest();
        request.Matricula = " MAT-2 ";
        request.TelefonoContacto = " 1144445555 ";
        request.EspecialidadId = 2;

        var dto = await servicio.ActualizarAsync(4, request);

        Assert.Equal("MAT-2", usuario.Medico!.Matricula);
        Assert.Equal("1144445555", usuario.Medico.TelefonoContacto);
        Assert.Equal(2, usuario.Medico.EspecialidadId);
        Assert.Equal("Cardiología", usuario.Medico.Especialidad?.Nombre);
        Assert.Equal(2, dto.EspecialidadId);
        Assert.Equal("Cardiología", dto.EspecialidadNombre);
    }

    [Fact]
    public async Task ActualizarAsync_MedicoLegacySinEspecialidad_PermiteEditarOtrosCampos()
    {
        var rol = DatosPrueba.RolMedico();
        var usuario = DatosPrueba.Usuario(4, rol, email: "medico@hospital.local", dni: "30123456");
        usuario.Medico = new Medico { Id = 2, UsuarioId = 4, Matricula = "MAT-1", TelefonoContacto = "111" };
        var (servicio, _, _) = CrearServicio(usuario);
        var request = ActualizarRequest();
        request.Matricula = " MAT-3 ";

        var dto = await servicio.ActualizarAsync(4, request);

        Assert.Equal("MAT-3", usuario.Medico!.Matricula);
        Assert.Null(usuario.Medico.EspecialidadId);
        Assert.Null(dto.EspecialidadId);
    }

    [Fact]
    public async Task ActualizarAsync_MedicoConEspecialidadInactiva_MantieneEspecialidadSinValidarActividad()
    {
        var rol = DatosPrueba.RolMedico();
        var usuario = DatosPrueba.Usuario(4, rol, email: "medico@hospital.local", dni: "30123456");
        usuario.Medico = new Medico
        {
            Id = 2,
            UsuarioId = 4,
            Matricula = "MAT-1",
            TelefonoContacto = "111",
            EspecialidadId = 3,
            Especialidad = DatosPrueba.Especialidad(3, "Pediatría", activa: false)
        };
        var (servicio, _, _) = CrearServicio(usuario);
        var request = ActualizarRequest();
        request.Matricula = "MAT-4";
        request.EspecialidadId = 3;

        var dto = await servicio.ActualizarAsync(4, request);

        Assert.Equal("MAT-4", usuario.Medico!.Matricula);
        Assert.Equal(3, usuario.Medico.EspecialidadId);
        Assert.Equal("Pediatría", dto.EspecialidadNombre);
    }

    [Fact]
    public async Task ActualizarAsync_MedicoCambiaAEspecialidadInactiva_LanzaValidation()
    {
        var rol = DatosPrueba.RolMedico();
        var usuario = DatosPrueba.Usuario(4, rol, email: "medico@hospital.local", dni: "30123456");
        usuario.Medico = new Medico { Id = 2, UsuarioId = 4, Matricula = "MAT-1", TelefonoContacto = "111" };
        var (servicio, _, _) = CrearServicio(usuario);
        var request = ActualizarRequest();
        request.Matricula = "MAT-2";
        request.EspecialidadId = 3;

        await Assert.ThrowsAsync<ValidationException>(() => servicio.ActualizarAsync(4, request));
    }

    [Fact]
    public async Task ActualizarAsync_EstadoInvalidoOInexistente_LanzaExcepciones()
    {
        var usuario = DatosPrueba.Usuario(4, DatosPrueba.RolPaciente());
        var (servicio, _, _) = CrearServicio(usuario);

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ActualizarAsync(4, ActualizarRequest((EstadoUsuario)0)));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ActualizarAsync(99, ActualizarRequest()));
    }

    [Fact]
    public async Task ActualizarPerfilAsync_Administrador_ActualizaCargo()
    {
        var usuario = DatosPrueba.Usuario(1, DatosPrueba.RolAdministrador());
        usuario.Administrador = new Administrador { Id = 1, UsuarioId = 1, Cargo = "Viejo" };
        var (servicio, _, _) = CrearServicio(usuario);

        var perfil = await servicio.ActualizarPerfilAsync(1, new ActualizarPerfilRequestDto
        {
            Nombre = "Nuevo",
            Apellido = "Admin",
            Email = "nuevo.admin@hospital.local",
            Dni = "30000111",
            Cargo = " Nuevo Cargo "
        });

        Assert.Equal("Nuevo Cargo", perfil.Cargo);
        Assert.Equal("Administrador", perfil.RolNombre);
    }

    [Fact]
    public async Task ActualizarPerfilAsync_CamposObligatoriosPorRol_LanzaValidation()
    {
        var admin = DatosPrueba.Usuario(1, DatosPrueba.RolAdministrador());
        var (servicioAdmin, _, _) = CrearServicio(admin);
        await Assert.ThrowsAsync<ValidationException>(() => servicioAdmin.ActualizarPerfilAsync(1,
            new ActualizarPerfilRequestDto
            {
                Nombre = "A", Apellido = "B", Email = "a@b.com", Dni = "30111222", Cargo = " "
            }));

        var medico = DatosPrueba.Usuario(2, DatosPrueba.RolMedico());
        var (servicioMedico, _, _) = CrearServicio(medico);
        await Assert.ThrowsAsync<ValidationException>(() => servicioMedico.ActualizarPerfilAsync(2,
            new ActualizarPerfilRequestDto
            {
                Nombre = "A", Apellido = "B", Email = "m@b.com", Dni = "30222333", Matricula = " "
            }));

        var paciente = DatosPrueba.Usuario(3, DatosPrueba.RolPaciente());
        var (servicioPaciente, _, _) = CrearServicio(paciente);
        await Assert.ThrowsAsync<ValidationException>(() => servicioPaciente.ActualizarPerfilAsync(3,
            new ActualizarPerfilRequestDto
            {
                Nombre = "A", Apellido = "B", Email = "p@b.com", Dni = "30333444"
            }));
        await Assert.ThrowsAsync<ValidationException>(() => servicioPaciente.ActualizarPerfilAsync(3,
            new ActualizarPerfilRequestDto
            {
                Nombre = "A",
                Apellido = "B",
                Email = "p@b.com",
                Dni = "30333444",
                FechaNacimiento = DateTime.UtcNow.Date.AddDays(1)
            }));
    }

    [Fact]
    public async Task CambiarEstadoAsync_SoloAceptaActivoEInactivo()
    {
        var usuario = DatosPrueba.Usuario(1, DatosPrueba.RolPaciente(), estado: EstadoUsuario.Activo);
        var (servicio, _, _) = CrearServicio(usuario);

        await servicio.CambiarEstadoAsync(1, EstadoUsuario.Inactivo);
        Assert.Equal(EstadoUsuario.Inactivo, usuario.Estado);

        await servicio.CambiarEstadoAsync(1, EstadoUsuario.Activo);
        Assert.Equal(EstadoUsuario.Activo, usuario.Estado);

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(1, EstadoUsuario.Pendiente));
        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(1, (EstadoUsuario)99));
        await Assert.ThrowsAsync<NotFoundException>(() => servicio.CambiarEstadoAsync(99, EstadoUsuario.Activo));
    }

    [Fact]
    public async Task EliminarAsync_Inexistente_LanzaNotFoundYExistenteSeElimina()
    {
        var usuario = DatosPrueba.Usuario(1, DatosPrueba.RolPaciente());
        var (servicio, usuarios, _) = CrearServicio(usuario);

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.EliminarAsync(99));
        await servicio.EliminarAsync(1);
        Assert.Empty(usuarios.Usuarios);
    }
}

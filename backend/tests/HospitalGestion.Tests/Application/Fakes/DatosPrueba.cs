using HospitalGestion.Application.Common;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Tests.Application.Fakes;

public static class DatosPrueba
{
    public static Rol RolAdministrador(int id = 1) => new()
    {
        Id = id,
        Nombre = RolesSistema.Administrador,
        Descripcion = "Administrador"
    };

    public static Rol RolMedico(int id = 2) => new()
    {
        Id = id,
        Nombre = RolesSistema.Medico,
        Descripcion = "Médico"
    };

    public static Rol RolPaciente(int id = 3) => new()
    {
        Id = id,
        Nombre = RolesSistema.Paciente,
        Descripcion = "Paciente"
    };

    public static Usuario Usuario(
        int id,
        Rol rol,
        string nombre = "Nombre",
        string apellido = "Apellido",
        string? email = null,
        string? dni = null,
        EstadoUsuario estado = EstadoUsuario.Activo,
        string password = "Password123")
        => new()
        {
            Id = id,
            Nombre = nombre,
            Apellido = apellido,
            Email = email ?? $"usuario{id}@hospital.local",
            Dni = dni ?? (10000000 + id).ToString(),
            PasswordHash = $"hash:{password}",
            Estado = estado,
            RolId = rol.Id,
            Rol = rol,
            FechaCreacion = new DateTime(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc)
        };

    public static Medico Medico(int id, int usuarioId, Rol rolMedico, string matricula = "MAT-001")
    {
        var usuario = Usuario(usuarioId, rolMedico, "Dr", $"Médico{id}", $"medico{id}@hospital.local", $"M{id:D7}");
        usuario.Medico = new Medico
        {
            Id = id,
            UsuarioId = usuarioId,
            Usuario = usuario,
            Matricula = matricula,
            TelefonoContacto = "1144445555"
        };
        return usuario.Medico;
    }

    public static Paciente Paciente(int id, int usuarioId, Rol rolPaciente, EstadoUsuario estado = EstadoUsuario.Activo)
    {
        var usuario = Usuario(usuarioId, rolPaciente, "Paciente", $"Apellido{id}", $"paciente{id}@hospital.local", $"P{id:D7}", estado);
        usuario.Paciente = new Paciente
        {
            Id = id,
            UsuarioId = usuarioId,
            Usuario = usuario,
            FechaNacimiento = new DateTime(1990, 5, 10),
            Direccion = "Calle 123",
            Telefono = "1155556666",
            ObraSocial = "Obra",
            NumeroAfiliado = "AF-1"
        };
        return usuario.Paciente;
    }

    public static Especialidad Especialidad(
        int id = 1,
        string nombre = "Clínica Médica",
        int duracionMinutos = 30,
        bool activa = true)
        => new()
        {
            Id = id,
            Nombre = nombre,
            Descripcion = "Especialidad de prueba",
            DuracionTurnoMinutos = duracionMinutos,
            Activa = activa
        };

    public static SolicitanteContexto Administrador(int usuarioId = 1)
        => new(usuarioId, RolesSistema.Administrador);

    public static SolicitanteContexto MedicoSolicitante(int usuarioId)
        => new(usuarioId, RolesSistema.Medico);

    public static SolicitanteContexto PacienteSolicitante(int usuarioId)
        => new(usuarioId, RolesSistema.Paciente);
}

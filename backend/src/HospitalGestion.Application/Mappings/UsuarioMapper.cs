using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class UsuarioMapper
{
    public static UsuarioDto ToDto(Usuario usuario, string rolNombre) => new()
    {
        Id = usuario.Id,
        Nombre = usuario.Nombre,
        Apellido = usuario.Apellido,
        Email = usuario.Email,
        Dni = usuario.Dni,
        Estado = usuario.Estado,
        RolId = usuario.RolId,
        RolNombre = rolNombre,
        FechaCreacion = usuario.FechaCreacion,
        Matricula = usuario.Medico?.Matricula,
        TelefonoContacto = usuario.Medico?.TelefonoContacto,
        EspecialidadId = usuario.Medico?.EspecialidadId,
        EspecialidadNombre = usuario.Medico?.Especialidad?.Nombre
    };

    public static PerfilUsuarioDto ToPerfilDto(Usuario usuario, string rolNombre) => new()
    {
        Id = usuario.Id,
        Nombre = usuario.Nombre,
        Apellido = usuario.Apellido,
        Email = usuario.Email,
        Dni = usuario.Dni,
        Estado = usuario.Estado,
        RolId = usuario.RolId,
        RolNombre = rolNombre,
        FechaCreacion = usuario.FechaCreacion,
        MedicoId = usuario.Medico?.Id,
        PacienteId = usuario.Paciente?.Id,
        Cargo = usuario.Administrador?.Cargo,
        Matricula = usuario.Medico?.Matricula,
        TelefonoContacto = usuario.Medico?.TelefonoContacto,
        EspecialidadId = usuario.Medico?.EspecialidadId,
        EspecialidadNombre = usuario.Medico?.Especialidad?.Nombre,
        FechaNacimiento = usuario.Paciente?.FechaNacimiento,
        Direccion = usuario.Paciente?.Direccion,
        Telefono = usuario.Paciente?.Telefono,
        ObraSocial = usuario.Paciente?.ObraSocial,
        NumeroAfiliado = usuario.Paciente?.NumeroAfiliado
    };
}

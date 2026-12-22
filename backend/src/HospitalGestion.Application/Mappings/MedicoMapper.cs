using HospitalGestion.Application.DTOs.Medicos;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class MedicoMapper
{
    public static MedicoResumenDto ToResumenDto(Medico medico) => new()
    {
        Id = medico.Id,
        NombreCompleto = $"{medico.Usuario.Nombre} {medico.Usuario.Apellido}".Trim(),
        Matricula = medico.Matricula
    };

    public static MedicoGestionDto ToGestionDto(
        Medico medico,
        IReadOnlyList<string> especialidades) => new()
    {
        Id = medico.Id,
        UsuarioId = medico.UsuarioId,
        NombreCompleto = $"{medico.Usuario.Nombre} {medico.Usuario.Apellido}".Trim(),
        Email = medico.Usuario.Email,
        Dni = medico.Usuario.Dni,
        Matricula = medico.Matricula,
        TelefonoContacto = medico.TelefonoContacto,
        Estado = medico.Usuario.Estado,
        EspecialidadAsignadaId = medico.EspecialidadId,
        EspecialidadAsignadaNombre = medico.Especialidad?.Nombre,
        Especialidades = especialidades
    };
}

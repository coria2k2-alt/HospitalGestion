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
}

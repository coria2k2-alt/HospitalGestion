using HospitalGestion.Application.DTOs.Especialidades;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class EspecialidadMapper
{
    public static EspecialidadDto ToDto(Especialidad especialidad) => new()
    {
        Id = especialidad.Id,
        Nombre = especialidad.Nombre,
        Descripcion = especialidad.Descripcion,
        DuracionTurnoMinutos = especialidad.DuracionTurnoMinutos,
        Activa = especialidad.Activa
    };
}

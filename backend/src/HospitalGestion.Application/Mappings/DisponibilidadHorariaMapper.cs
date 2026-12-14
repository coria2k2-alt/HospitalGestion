using HospitalGestion.Application.DTOs.Disponibilidades;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class DisponibilidadHorariaMapper
{
    public static DisponibilidadHorariaDto ToDto(DisponibilidadHoraria disponibilidad) => new()
    {
        Id = disponibilidad.Id,
        MedicoId = disponibilidad.MedicoId,
        EspecialidadId = disponibilidad.EspecialidadId,
        EspecialidadNombre = disponibilidad.Especialidad?.Nombre ?? string.Empty,
        Dia = disponibilidad.Dia,
        HoraInicio = disponibilidad.HoraInicio,
        HoraFin = disponibilidad.HoraFin,
        Activa = disponibilidad.Activa
    };
}

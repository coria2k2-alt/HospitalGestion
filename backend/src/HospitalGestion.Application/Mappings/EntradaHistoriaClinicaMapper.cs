using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Domain.Entities;
using System.Collections.Generic;

namespace HospitalGestion.Application.Mappings;

public static class EntradaHistoriaClinicaMapper
{
    public static EntradaHistoriaClinicaDto ToDto(EntradaHistoriaClinica entrada)
    {
        return new EntradaHistoriaClinicaDto
        {
            Id = entrada.Id,
            AtencionMedicaId = entrada.AtencionMedicaId,
            PacienteId = entrada.PacienteId,
            Contenido = entrada.Contenido,
            FechaCreacion = entrada.FechaCreacion,
            UsuarioId = entrada.UsuarioId
        };
    }

    public static IReadOnlyList<EntradaHistoriaClinicaDto> ToDtoList(IEnumerable<EntradaHistoriaClinica> entradas)
    {
        return entradas.Select(ToDto).ToList();
    }
}

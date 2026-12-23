using HospitalGestion.Application.DTOs.Recetas;
using HospitalGestion.Domain.Entities;
using System.Collections.Generic;
using System.Linq;

namespace HospitalGestion.Application.Mappings;

public static class RecetaMedicaMapper
{
    public static RecetaMedicaDto ToDto(RecetaMedica receta) => new()
    {
        Id = receta.Id,
        AtencionMedicaId = receta.AtencionMedicaId,
        MedicoId = receta.MedicoId,
        MedicoNombreCompleto = NombreCompleto(receta.Medico?.Usuario),
        PacienteId = receta.PacienteId,
        PacienteNombreCompleto = NombreCompleto(receta.Paciente?.Usuario),
        FechaEmision = ComoUtc(receta.FechaEmision),
        IndicacionesGenerales = receta.IndicacionesGenerales,
        Items = (receta.Items ?? new List<ItemReceta>()).Select(ItemToDto).ToList()
    };

    private static ItemRecetaDto ItemToDto(ItemReceta item) => new()
    {
        Id = item.Id,
        RecetaMedicaId = item.RecetaMedicaId,
        Medicamento = item.Medicamento,
        Dosis = item.Dosis,
        Frecuencia = item.Frecuencia,
        Duracion = item.Duracion,
        Indicaciones = item.Indicaciones
    };

    private static string NombreCompleto(Usuario? usuario)
        => usuario is null ? string.Empty : $"{usuario.Nombre} {usuario.Apellido}".Trim();

    private static DateTime ComoUtc(DateTime fecha) => fecha.Kind switch
    {
        DateTimeKind.Utc => fecha,
        DateTimeKind.Local => fecha.ToUniversalTime(),
        _ => DateTime.SpecifyKind(fecha, DateTimeKind.Utc)
    };
}

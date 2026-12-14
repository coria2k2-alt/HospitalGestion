using System.Collections.Generic;

namespace HospitalGestion.Application.DTOs.Recetas;

public class CrearRecetaMedicaRequestDto
{
    public int AtencionMedicaId { get; set; }
    public string? IndicacionesGenerales { get; set; }
    public ICollection<CrearItemRecetaRequestDto> Items { get; set; } = new List<CrearItemRecetaRequestDto>();
}

public class CrearItemRecetaRequestDto
{
    public string Medicamento { get; set; } = string.Empty;
    public string? Dosis { get; set; }
    public string? Frecuencia { get; set; }
    public string? Duracion { get; set; }
    public string? Indicaciones { get; set; }
}

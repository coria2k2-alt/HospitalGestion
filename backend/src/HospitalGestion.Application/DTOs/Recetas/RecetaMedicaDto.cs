using System.Collections.Generic;

namespace HospitalGestion.Application.DTOs.Recetas;

public class RecetaMedicaDto
{
    public int Id { get; set; }
    public int AtencionMedicaId { get; set; }
    public int MedicoId { get; set; }
    public string MedicoNombreCompleto { get; set; } = string.Empty;
    public int PacienteId { get; set; }
    public string PacienteNombreCompleto { get; set; } = string.Empty;
    public DateTime FechaEmision { get; set; }
    public string? IndicacionesGenerales { get; set; }
    public ICollection<ItemRecetaDto> Items { get; set; } = new List<ItemRecetaDto>();
}

using System.Collections.Generic;

namespace HospitalGestion.Domain.Entities;

public class RecetaMedica
{
    public int Id { get; set; }
    public int AtencionMedicaId { get; set; }
    public AtencionMedica AtencionMedica { get; set; } = null!;
    public int MedicoId { get; set; }
    public Medico Medico { get; set; } = null!;
    public int PacienteId { get; set; }
    public Paciente Paciente { get; set; } = null!;
    public DateTime FechaEmision { get; set; } = DateTime.UtcNow;
    public string? IndicacionesGenerales { get; set; }
    public ICollection<ItemReceta> Items { get; set; } = new List<ItemReceta>();
}

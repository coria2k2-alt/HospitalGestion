namespace HospitalGestion.Domain.Entities;

public class ItemReceta
{
    public int Id { get; set; }
    public int RecetaMedicaId { get; set; }
    public RecetaMedica RecetaMedica { get; set; } = null!;
    public string Medicamento { get; set; } = string.Empty;
    public string? Dosis { get; set; }
    public string? Frecuencia { get; set; }
    public string? Duracion { get; set; }
    public string? Indicaciones { get; set; }
}

namespace HospitalGestion.Application.DTOs.Recetas;

public class ItemRecetaDto
{
    public int Id { get; set; }
    public int RecetaMedicaId { get; set; }
    public string Medicamento { get; set; } = string.Empty;
    public string? Dosis { get; set; }
    public string? Frecuencia { get; set; }
    public string? Duracion { get; set; }
    public string? Indicaciones { get; set; }
}

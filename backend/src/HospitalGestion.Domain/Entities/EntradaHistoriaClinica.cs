namespace HospitalGestion.Domain.Entities;

public class EntradaHistoriaClinica
{
    public int Id { get; set; }
    public int AtencionMedicaId { get; set; }
    public AtencionMedica AtencionMedica { get; set; } = null!;
    public int PacienteId { get; set; }
    public Paciente Paciente { get; set; } = null!;
    public string Contenido { get; set; } = string.Empty;
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public int? UsuarioId { get; set; }
}

namespace HospitalGestion.Application.DTOs.Atenciones;

public class EntradaHistoriaClinicaDto
{
    public int Id { get; set; }
    public int AtencionMedicaId { get; set; }
    public int PacienteId { get; set; }
    public string Contenido { get; set; } = string.Empty;
    public DateTime FechaCreacion { get; set; }
    public int? UsuarioId { get; set; }
}

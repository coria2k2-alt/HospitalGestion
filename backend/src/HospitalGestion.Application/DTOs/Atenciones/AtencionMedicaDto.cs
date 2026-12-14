using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Atenciones;

public class AtencionMedicaDto
{
    public int Id { get; set; }
    public int TurnoId { get; set; }
    public int MedicoId { get; set; }
    public string MedicoNombreCompleto { get; set; } = string.Empty;
    public int PacienteId { get; set; }
    public string PacienteNombreCompleto { get; set; } = string.Empty;
    public string Diagnostico { get; set; } = string.Empty;
    public string? Tratamiento { get; set; }
    public EstadoAtencion Estado { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime? FechaCierre { get; set; }
    public string? ObservacionesCierre { get; set; }
}

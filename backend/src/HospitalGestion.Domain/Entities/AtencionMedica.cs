using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Domain.Entities;

public class AtencionMedica
{
    public int Id { get; set; }
    public int TurnoId { get; set; }
    public Turno Turno { get; set; } = null!;
    public int MedicoId { get; set; }
    public Medico Medico { get; set; } = null!;
    public int PacienteId { get; set; }
    public Paciente Paciente { get; set; } = null!;
    public string Diagnostico { get; set; } = string.Empty;
    public string? Tratamiento { get; set; }
    public EstadoAtencion Estado { get; set; } = EstadoAtencion.EnCurso;
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public DateTime? FechaCierre { get; set; }
    public string? ObservacionesCierre { get; set; }
}

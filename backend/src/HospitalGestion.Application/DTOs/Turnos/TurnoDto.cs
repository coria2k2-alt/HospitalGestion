using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Turnos;

public class TurnoDto
{
    public int Id { get; set; }
    public int MedicoId { get; set; }
    public string MedicoNombreCompleto { get; set; } = string.Empty;
    public int PacienteId { get; set; }
    public string PacienteNombreCompleto { get; set; } = string.Empty;
    public int EspecialidadId { get; set; }
    public string EspecialidadNombre { get; set; } = string.Empty;
    public DateTime FechaHoraInicio { get; set; }
    public DateTime FechaHoraFin { get; set; }
    public EstadoTurno Estado { get; set; }
    public string? MotivoConsulta { get; set; }
    public string? Observaciones { get; set; }
    public string? MotivoCancelacion { get; set; }
    public DateTime FechaCreacion { get; set; }
    public DateTime FechaActualizacion { get; set; }
}

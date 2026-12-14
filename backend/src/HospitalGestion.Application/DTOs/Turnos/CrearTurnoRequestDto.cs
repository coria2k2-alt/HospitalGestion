namespace HospitalGestion.Application.DTOs.Turnos;

public class CrearTurnoRequestDto
{
    public int MedicoId { get; set; }
    public int EspecialidadId { get; set; }
    public DateTime FechaHoraInicio { get; set; }
    public string? MotivoConsulta { get; set; }
    public int? PacienteId { get; set; }
}

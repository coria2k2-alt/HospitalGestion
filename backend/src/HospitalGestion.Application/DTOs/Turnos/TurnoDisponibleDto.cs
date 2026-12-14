namespace HospitalGestion.Application.DTOs.Turnos;

public class TurnoDisponibleDto
{
    public int MedicoId { get; set; }
    public int EspecialidadId { get; set; }
    public DateTime FechaHoraInicio { get; set; }
    public DateTime FechaHoraFin { get; set; }
}

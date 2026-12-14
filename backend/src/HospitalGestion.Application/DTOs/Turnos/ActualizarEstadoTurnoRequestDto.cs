using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Turnos;

public class ActualizarEstadoTurnoRequestDto
{
    public EstadoTurno Estado { get; set; }
    public string? Observaciones { get; set; }
}

using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Disponibilidades;

public class ActualizarDisponibilidadHorariaRequestDto
{
    public int EspecialidadId { get; set; }
    public DiaSemana Dia { get; set; }
    public TimeOnly HoraInicio { get; set; }
    public TimeOnly HoraFin { get; set; }
    public bool Activa { get; set; } = true;
}

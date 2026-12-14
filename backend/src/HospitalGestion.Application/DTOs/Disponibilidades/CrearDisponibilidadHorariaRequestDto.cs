using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Disponibilidades;

public class CrearDisponibilidadHorariaRequestDto
{
    public int MedicoId { get; set; }
    public int EspecialidadId { get; set; }
    public DiaSemana Dia { get; set; }
    public TimeOnly HoraInicio { get; set; }
    public TimeOnly HoraFin { get; set; }
    public bool Activa { get; set; } = true;
}

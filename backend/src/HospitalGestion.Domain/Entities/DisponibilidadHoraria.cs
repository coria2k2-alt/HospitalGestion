using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Domain.Entities;

public class DisponibilidadHoraria
{
    public int Id { get; set; }
    public int MedicoId { get; set; }
    public Medico Medico { get; set; } = null!;
    public int EspecialidadId { get; set; }
    public Especialidad Especialidad { get; set; } = null!;
    public DiaSemana Dia { get; set; }
    public TimeOnly HoraInicio { get; set; }
    public TimeOnly HoraFin { get; set; }
    public bool Activa { get; set; } = true;

    public bool SeSuperponeCon(TimeOnly inicio, TimeOnly fin)
        => ReglasHorarias.SeSuperponen(HoraInicio, HoraFin, inicio, fin);
}

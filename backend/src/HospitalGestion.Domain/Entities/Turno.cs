using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Domain.Entities;

public class Turno
{
    public int Id { get; set; }
    public int MedicoId { get; set; }
    public Medico Medico { get; set; } = null!;
    public int PacienteId { get; set; }
    public Paciente Paciente { get; set; } = null!;
    public int EspecialidadId { get; set; }
    public Especialidad Especialidad { get; set; } = null!;
    public DateTime FechaHoraInicio { get; set; }
    public DateTime FechaHoraFin { get; set; }
    public EstadoTurno Estado { get; set; } = EstadoTurno.Reservado;
    public string? MotivoConsulta { get; set; }
    public string? Observaciones { get; set; }
    public string? MotivoCancelacion { get; set; }
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    public DateTime FechaActualizacion { get; set; } = DateTime.UtcNow;

    public bool PuedeTransicionarA(EstadoTurno nuevoEstado)
        => EstadoTurnoExtensions.EsTransicionValida(Estado, nuevoEstado);

    public bool SeSuperponeCon(DateTime inicio, DateTime fin)
        => ReglasHorarias.SeSuperponen(FechaHoraInicio, FechaHoraFin, inicio, fin);
}

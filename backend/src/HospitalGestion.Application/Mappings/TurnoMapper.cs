using HospitalGestion.Application.DTOs.Turnos;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class TurnoMapper
{
    public static TurnoDto ToDto(Turno turno) => new()
    {
        Id = turno.Id,
        MedicoId = turno.MedicoId,
        MedicoNombreCompleto = NombreCompleto(turno.Medico?.Usuario),
        PacienteId = turno.PacienteId,
        PacienteNombreCompleto = NombreCompleto(turno.Paciente?.Usuario),
        EspecialidadId = turno.EspecialidadId,
        EspecialidadNombre = turno.Especialidad?.Nombre ?? string.Empty,
        FechaHoraInicio = ComoUtc(turno.FechaHoraInicio),
        FechaHoraFin = ComoUtc(turno.FechaHoraFin),
        Estado = turno.Estado,
        MotivoConsulta = turno.MotivoConsulta,
        Observaciones = turno.Observaciones,
        MotivoCancelacion = turno.MotivoCancelacion,
        FechaCreacion = ComoUtc(turno.FechaCreacion),
        FechaActualizacion = ComoUtc(turno.FechaActualizacion)
    };

    private static string NombreCompleto(Usuario? usuario)
        => usuario is null ? string.Empty : $"{usuario.Nombre} {usuario.Apellido}".Trim();

    private static DateTime ComoUtc(DateTime fecha) => fecha.Kind switch
    {
        DateTimeKind.Utc => fecha,
        DateTimeKind.Local => fecha.ToUniversalTime(),
        _ => DateTime.SpecifyKind(fecha, DateTimeKind.Utc)
    };
}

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
        FechaHoraInicio = turno.FechaHoraInicio,
        FechaHoraFin = turno.FechaHoraFin,
        Estado = turno.Estado,
        MotivoConsulta = turno.MotivoConsulta,
        Observaciones = turno.Observaciones,
        MotivoCancelacion = turno.MotivoCancelacion,
        FechaCreacion = turno.FechaCreacion,
        FechaActualizacion = turno.FechaActualizacion
    };

    private static string NombreCompleto(Usuario? usuario)
        => usuario is null ? string.Empty : $"{usuario.Nombre} {usuario.Apellido}".Trim();
}

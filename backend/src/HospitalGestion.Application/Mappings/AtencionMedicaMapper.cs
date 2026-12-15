using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class AtencionMedicaMapper
{
    public static AtencionMedicaDto ToDto(AtencionMedica atencion) => new()
    {
        Id = atencion.Id,
        TurnoId = atencion.TurnoId,
        MedicoId = atencion.MedicoId,
        MedicoNombreCompleto = NombreCompleto(atencion.Medico?.Usuario),
        PacienteId = atencion.PacienteId,
        PacienteNombreCompleto = NombreCompleto(atencion.Paciente?.Usuario),
        Diagnostico = atencion.Diagnostico,
        Tratamiento = atencion.Tratamiento,
        Estado = atencion.Estado,
        FechaCreacion = atencion.FechaCreacion,
        FechaCierre = atencion.FechaCierre,
        ObservacionesCierre = atencion.ObservacionesCierre
    };

    private static string NombreCompleto(Usuario? usuario)
        => usuario is null ? string.Empty : $"{usuario.Nombre} {usuario.Apellido}".Trim();
}

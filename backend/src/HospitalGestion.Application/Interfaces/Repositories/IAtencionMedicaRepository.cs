using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IAtencionMedicaRepository
{
    Task<AtencionMedica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<AtencionMedica?> ObtenerPorTurnoIdAsync(int turnoId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AtencionMedica>> ObtenerPorPacienteAsync(int pacienteId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AtencionMedica>> ObtenerPorMedicoAsync(int medicoId, CancellationToken cancellationToken = default);
    Task<AtencionMedica> AgregarAsync(AtencionMedica atencion, CancellationToken cancellationToken = default);
    Task ActualizarAsync(AtencionMedica atencion, CancellationToken cancellationToken = default);
}

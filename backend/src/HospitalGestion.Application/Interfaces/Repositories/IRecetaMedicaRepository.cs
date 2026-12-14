using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IRecetaMedicaRepository
{
    Task<RecetaMedica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<RecetaMedica?> ObtenerPorAtencionAsync(int atencionMedicaId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RecetaMedica>> ObtenerPorPacienteAsync(int pacienteId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RecetaMedica>> ObtenerPorMedicoAsync(int medicoId, CancellationToken cancellationToken = default);
    Task<RecetaMedica> AgregarAsync(RecetaMedica receta, CancellationToken cancellationToken = default);
}

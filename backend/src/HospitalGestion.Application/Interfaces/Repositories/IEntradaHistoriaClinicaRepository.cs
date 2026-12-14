using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IEntradaHistoriaClinicaRepository
{
    Task<EntradaHistoriaClinica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<EntradaHistoriaClinica>> ObtenerPorAtencionAsync(int atencionMedicaId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<EntradaHistoriaClinica>> ObtenerPorPacienteAsync(int pacienteId, CancellationToken cancellationToken = default);
    Task<EntradaHistoriaClinica> AgregarAsync(EntradaHistoriaClinica entrada, CancellationToken cancellationToken = default);
}

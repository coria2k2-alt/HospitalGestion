using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IEspecialidadRepository
{
    Task<IReadOnlyList<Especialidad>> ObtenerTodasAsync(
        bool? soloActivas = null,
        CancellationToken cancellationToken = default);

    Task<Especialidad?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);

    Task<bool> ExisteNombreAsync(
        string nombre,
        int? excluirId = null,
        CancellationToken cancellationToken = default);

    Task<Especialidad> AgregarAsync(Especialidad especialidad, CancellationToken cancellationToken = default);

    Task ActualizarAsync(Especialidad especialidad, CancellationToken cancellationToken = default);
}

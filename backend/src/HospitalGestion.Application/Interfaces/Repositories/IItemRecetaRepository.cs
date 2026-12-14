using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IItemRecetaRepository
{
    Task<ItemReceta?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<ItemReceta>> ObtenerPorRecetaAsync(int recetaMedicaId, CancellationToken cancellationToken = default);
}

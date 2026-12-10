using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IRolRepository
{
    Task<Rol?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Rol?> ObtenerPorNombreAsync(string nombre, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Rol>> ObtenerTodosAsync(CancellationToken cancellationToken = default);
}

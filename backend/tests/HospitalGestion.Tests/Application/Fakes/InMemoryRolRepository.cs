using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryRolRepository : IRolRepository
{
    private readonly List<Rol> _roles;

    public InMemoryRolRepository(params Rol[] iniciales)
    {
        _roles = iniciales.ToList();
    }

    public Task<Rol?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_roles.FirstOrDefault(r => r.Id == id));

    public Task<Rol?> ObtenerPorNombreAsync(string nombre, CancellationToken cancellationToken = default)
        => Task.FromResult(_roles.FirstOrDefault(r =>
            string.Equals(r.Nombre, nombre, StringComparison.OrdinalIgnoreCase)));

    public Task<IReadOnlyList<Rol>> ObtenerTodosAsync(CancellationToken cancellationToken = default)
        => Task.FromResult<IReadOnlyList<Rol>>(_roles.ToList());
}

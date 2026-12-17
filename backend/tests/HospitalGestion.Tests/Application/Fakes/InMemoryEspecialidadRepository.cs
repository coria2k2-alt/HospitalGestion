using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryEspecialidadRepository : IEspecialidadRepository
{
    private readonly List<Especialidad> _especialidades;

    public InMemoryEspecialidadRepository(params Especialidad[] iniciales)
    {
        _especialidades = iniciales.ToList();
    }

    public Task<IReadOnlyList<Especialidad>> ObtenerTodasAsync(
        bool? soloActivas = null,
        CancellationToken cancellationToken = default)
    {
        var resultado = soloActivas.HasValue
            ? _especialidades.Where(e => e.Activa == soloActivas.Value)
            : _especialidades;
        return Task.FromResult<IReadOnlyList<Especialidad>>(resultado.ToList());
    }

    public Task<Especialidad?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_especialidades.FirstOrDefault(e => e.Id == id));

    public Task<bool> ExisteNombreAsync(
        string nombre,
        int? excluirId = null,
        CancellationToken cancellationToken = default)
        => Task.FromResult(_especialidades.Any(e =>
            (!excluirId.HasValue || e.Id != excluirId.Value)
            && string.Equals(e.Nombre, nombre, StringComparison.OrdinalIgnoreCase)));

    public Task<Especialidad> AgregarAsync(Especialidad especialidad, CancellationToken cancellationToken = default)
    {
        if (especialidad.Id == 0)
        {
            especialidad.Id = _especialidades.Count == 0 ? 1 : _especialidades.Max(e => e.Id) + 1;
        }

        _especialidades.Add(especialidad);
        return Task.FromResult(especialidad);
    }

    public Task ActualizarAsync(Especialidad especialidad, CancellationToken cancellationToken = default)
        => Task.CompletedTask;
}

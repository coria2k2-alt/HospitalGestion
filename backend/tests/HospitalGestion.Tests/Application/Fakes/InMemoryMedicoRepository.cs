using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryMedicoRepository : IMedicoRepository
{
    private readonly List<Medico> _medicos;

    public InMemoryMedicoRepository(params Medico[] iniciales)
    {
        _medicos = iniciales.ToList();
    }

    public Task<Medico?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_medicos.FirstOrDefault(m => m.Id == id));

    public Task<Medico?> ObtenerPorUsuarioIdAsync(int usuarioId, CancellationToken cancellationToken = default)
        => Task.FromResult(_medicos.FirstOrDefault(m => m.UsuarioId == usuarioId));

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_medicos.Any(m => m.Id == id));
}

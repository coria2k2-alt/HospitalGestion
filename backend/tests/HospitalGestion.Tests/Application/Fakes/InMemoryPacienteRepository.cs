using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryPacienteRepository : IPacienteRepository
{
    private readonly List<Paciente> _pacientes;

    public InMemoryPacienteRepository(params Paciente[] iniciales)
    {
        _pacientes = iniciales.ToList();
    }

    public Task<Paciente?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_pacientes.FirstOrDefault(p => p.Id == id));

    public Task<Paciente?> ObtenerPorUsuarioIdAsync(int usuarioId, CancellationToken cancellationToken = default)
        => Task.FromResult(_pacientes.FirstOrDefault(p => p.UsuarioId == usuarioId));

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_pacientes.Any(p => p.Id == id));
}

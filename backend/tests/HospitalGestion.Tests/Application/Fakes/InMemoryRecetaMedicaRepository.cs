using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryRecetaMedicaRepository : IRecetaMedicaRepository
{
    private readonly List<RecetaMedica> _recetas;

    public InMemoryRecetaMedicaRepository(params RecetaMedica[] iniciales)
    {
        _recetas = iniciales.ToList();
    }

    public IReadOnlyList<RecetaMedica> Recetas => _recetas;

    public CancellationToken UltimoToken { get; private set; }

    public Task<RecetaMedica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_recetas.FirstOrDefault(r => r.Id == id));
    }

    public Task<RecetaMedica?> ObtenerPorAtencionAsync(int atencionMedicaId, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_recetas.FirstOrDefault(r => r.AtencionMedicaId == atencionMedicaId));
    }

    public Task<IReadOnlyList<RecetaMedica>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<RecetaMedica>>(_recetas
            .Where(r => r.PacienteId == pacienteId)
            .ToList());
    }

    public Task<IReadOnlyList<RecetaMedica>> ObtenerPorMedicoAsync(
        int medicoId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<RecetaMedica>>(_recetas
            .Where(r => r.MedicoId == medicoId)
            .ToList());
    }

    public Task<RecetaMedica> AgregarAsync(RecetaMedica receta, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        if (receta.Id == 0)
        {
            receta.Id = _recetas.Count == 0 ? 1 : _recetas.Max(r => r.Id) + 1;
        }

        var itemId = 1;
        foreach (var item in receta.Items)
        {
            item.Id = itemId++;
            item.RecetaMedicaId = receta.Id;
        }

        _recetas.Add(receta);
        return Task.FromResult(receta);
    }

    private void RegistrarToken(CancellationToken cancellationToken)
    {
        UltimoToken = cancellationToken;
        cancellationToken.ThrowIfCancellationRequested();
    }
}

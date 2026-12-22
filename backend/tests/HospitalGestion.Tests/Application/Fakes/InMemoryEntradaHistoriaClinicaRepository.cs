using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryEntradaHistoriaClinicaRepository : IEntradaHistoriaClinicaRepository
{
    private readonly List<EntradaHistoriaClinica> _entradas;

    public InMemoryEntradaHistoriaClinicaRepository(params EntradaHistoriaClinica[] iniciales)
    {
        _entradas = iniciales.ToList();
    }

    public IReadOnlyList<EntradaHistoriaClinica> Entradas => _entradas;

    public CancellationToken UltimoToken { get; private set; }

    public Task<EntradaHistoriaClinica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_entradas.FirstOrDefault(e => e.Id == id));
    }

    public Task<IReadOnlyList<EntradaHistoriaClinica>> ObtenerPorAtencionAsync(
        int atencionMedicaId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<EntradaHistoriaClinica>>(_entradas
            .Where(e => e.AtencionMedicaId == atencionMedicaId)
            .ToList());
    }

    public Task<IReadOnlyList<EntradaHistoriaClinica>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<EntradaHistoriaClinica>>(_entradas
            .Where(e => e.PacienteId == pacienteId)
            .ToList());
    }

    public Task<EntradaHistoriaClinica> AgregarAsync(
        EntradaHistoriaClinica entrada,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        if (entrada.Id == 0)
        {
            entrada.Id = _entradas.Count == 0 ? 1 : _entradas.Max(e => e.Id) + 1;
        }

        _entradas.Add(entrada);
        return Task.FromResult(entrada);
    }

    private void RegistrarToken(CancellationToken cancellationToken)
    {
        UltimoToken = cancellationToken;
        cancellationToken.ThrowIfCancellationRequested();
    }
}

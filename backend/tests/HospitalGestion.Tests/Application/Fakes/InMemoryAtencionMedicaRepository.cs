using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryAtencionMedicaRepository : IAtencionMedicaRepository
{
    private readonly List<AtencionMedica> _atenciones;

    public InMemoryAtencionMedicaRepository(params AtencionMedica[] iniciales)
    {
        _atenciones = iniciales.ToList();
    }

    public CancellationToken UltimoToken { get; private set; }

    public Task<AtencionMedica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_atenciones.FirstOrDefault(a => a.Id == id));
    }

    public Task<AtencionMedica?> ObtenerPorTurnoIdAsync(int turnoId, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_atenciones.FirstOrDefault(a => a.TurnoId == turnoId));
    }

    public Task<IReadOnlyList<AtencionMedica>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<AtencionMedica>>(_atenciones
            .Where(a => a.PacienteId == pacienteId)
            .ToList());
    }

    public Task<IReadOnlyList<AtencionMedica>> ObtenerPorMedicoAsync(
        int medicoId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<AtencionMedica>>(_atenciones
            .Where(a => a.MedicoId == medicoId)
            .ToList());
    }

    public Task<AtencionMedica> AgregarAsync(
        AtencionMedica atencion,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        if (atencion.Id == 0)
        {
            atencion.Id = _atenciones.Count == 0 ? 1 : _atenciones.Max(a => a.Id) + 1;
        }

        _atenciones.Add(atencion);
        return Task.FromResult(atencion);
    }

    public Task ActualizarAsync(
        AtencionMedica atencion,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.CompletedTask;
    }

    private void RegistrarToken(CancellationToken cancellationToken)
    {
        UltimoToken = cancellationToken;
        cancellationToken.ThrowIfCancellationRequested();
    }
}

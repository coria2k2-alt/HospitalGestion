using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryTurnoRepository : ITurnoRepository
{
    private readonly List<Turno> _turnos;

    public InMemoryTurnoRepository(params Turno[] iniciales)
    {
        _turnos = iniciales.ToList();
    }

    public IReadOnlyList<Turno> Turnos => _turnos;

    public CancellationToken UltimoToken { get; private set; }

    public Task<Turno?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_turnos.FirstOrDefault(t => t.Id == id));
    }

    public Task<IReadOnlyList<Turno>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<Turno>>(_turnos
            .Where(t => t.PacienteId == pacienteId)
            .ToList());
    }

    public Task<IReadOnlyList<Turno>> ObtenerPorMedicoAsync(
        int medicoId,
        DateTime? desde = null,
        DateTime? hasta = null,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        var resultado = _turnos.Where(t => t.MedicoId == medicoId);
        if (desde.HasValue)
        {
            resultado = resultado.Where(t => t.FechaHoraInicio >= desde.Value);
        }

        if (hasta.HasValue)
        {
            resultado = resultado.Where(t => t.FechaHoraInicio <= hasta.Value);
        }

        return Task.FromResult<IReadOnlyList<Turno>>(resultado.ToList());
    }

    public Task<IReadOnlyList<Turno>> ObtenerPorMedicoYRangoAsync(
        int medicoId,
        DateTime desde,
        DateTime hasta,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<Turno>>(_turnos
            .Where(t => t.MedicoId == medicoId
                && t.FechaHoraInicio >= desde
                && t.FechaHoraInicio < hasta)
            .ToList());
    }

    public Task<bool> ExisteSuperposicionAsync(
        int medicoId,
        DateTime fechaHoraInicio,
        DateTime fechaHoraFin,
        int? excluirId = null,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_turnos.Any(t =>
            t.MedicoId == medicoId
            && t.Estado != EstadoTurno.Cancelado
            && (!excluirId.HasValue || t.Id != excluirId.Value)
            && ReglasHorarias.SeSuperponen(t.FechaHoraInicio, t.FechaHoraFin, fechaHoraInicio, fechaHoraFin)));
    }

    public Task<Turno> AgregarAsync(Turno turno, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        if (turno.Id == 0)
        {
            turno.Id = _turnos.Count == 0 ? 1 : _turnos.Max(t => t.Id) + 1;
        }

        _turnos.Add(turno);
        return Task.FromResult(turno);
    }

    public Task ActualizarAsync(Turno turno, CancellationToken cancellationToken = default)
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

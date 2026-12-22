using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryDisponibilidadHorariaRepository : IDisponibilidadHorariaRepository
{
    private readonly List<DisponibilidadHoraria> _disponibilidades;

    public InMemoryDisponibilidadHorariaRepository(params DisponibilidadHoraria[] iniciales)
    {
        _disponibilidades = iniciales.ToList();
    }

    public IReadOnlyList<DisponibilidadHoraria> Disponibilidades => _disponibilidades;

    public CancellationToken UltimoToken { get; private set; }

    public Task<DisponibilidadHoraria?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_disponibilidades.FirstOrDefault(d => d.Id == id));
    }

    public Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerPorMedicoAsync(
        int medicoId,
        bool? soloActivas = null,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        var resultado = _disponibilidades.Where(d => d.MedicoId == medicoId);
        if (soloActivas.HasValue)
        {
            resultado = resultado.Where(d => d.Activa == soloActivas.Value);
        }

        return Task.FromResult<IReadOnlyList<DisponibilidadHoraria>>(resultado.ToList());
    }

    public Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerPorMedicoYDiaAsync(
        int medicoId,
        DiaSemana dia,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<DisponibilidadHoraria>>(_disponibilidades
            .Where(d => d.MedicoId == medicoId && d.Dia == dia)
            .ToList());
    }

    public Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerTodasActivasAsync(
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<DisponibilidadHoraria>>(_disponibilidades
            .Where(d => d.Activa)
            .ToList());
    }

    public Task<bool> ExisteSuperposicionAsync(
        int medicoId,
        DiaSemana dia,
        TimeOnly horaInicio,
        TimeOnly horaFin,
        int? excluirId = null,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_disponibilidades.Any(d =>
            d.MedicoId == medicoId
            && d.Dia == dia
            && d.Activa
            && (!excluirId.HasValue || d.Id != excluirId.Value)
            && ReglasHorarias.SeSuperponen(d.HoraInicio, d.HoraFin, horaInicio, horaFin)));
    }

    public Task<DisponibilidadHoraria> AgregarAsync(
        DisponibilidadHoraria disponibilidad,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        if (disponibilidad.Id == 0)
        {
            disponibilidad.Id = _disponibilidades.Count == 0
                ? 1
                : _disponibilidades.Max(d => d.Id) + 1;
        }

        _disponibilidades.Add(disponibilidad);
        return Task.FromResult(disponibilidad);
    }

    public Task ActualizarAsync(
        DisponibilidadHoraria disponibilidad,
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

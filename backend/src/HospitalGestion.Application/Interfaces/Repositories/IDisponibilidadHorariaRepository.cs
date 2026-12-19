using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IDisponibilidadHorariaRepository
{
    Task<DisponibilidadHoraria?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerPorMedicoAsync(
        int medicoId,
        bool? soloActivas = null,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerPorMedicoYDiaAsync(
        int medicoId,
        DiaSemana dia,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerTodasActivasAsync(
        CancellationToken cancellationToken = default);

    Task<bool> ExisteSuperposicionAsync(
        int medicoId,
        DiaSemana dia,
        TimeOnly horaInicio,
        TimeOnly horaFin,
        int? excluirId = null,
        CancellationToken cancellationToken = default);

    Task<DisponibilidadHoraria> AgregarAsync(
        DisponibilidadHoraria disponibilidad,
        CancellationToken cancellationToken = default);

    Task ActualizarAsync(
        DisponibilidadHoraria disponibilidad,
        CancellationToken cancellationToken = default);
}

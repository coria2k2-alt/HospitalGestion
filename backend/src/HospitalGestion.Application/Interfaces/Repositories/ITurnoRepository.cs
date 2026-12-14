using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface ITurnoRepository
{
    Task<Turno?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Turno>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Turno>> ObtenerPorMedicoAsync(
        int medicoId,
        DateTime? desde = null,
        DateTime? hasta = null,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<Turno>> ObtenerPorMedicoYRangoAsync(
        int medicoId,
        DateTime desde,
        DateTime hasta,
        CancellationToken cancellationToken = default);

    Task<bool> ExisteSuperposicionAsync(
        int medicoId,
        DateTime fechaHoraInicio,
        DateTime fechaHoraFin,
        int? excluirId = null,
        CancellationToken cancellationToken = default);

    Task<Turno> AgregarAsync(Turno turno, CancellationToken cancellationToken = default);

    Task ActualizarAsync(Turno turno, CancellationToken cancellationToken = default);
}

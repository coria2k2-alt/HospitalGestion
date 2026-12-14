using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Turnos;

namespace HospitalGestion.Application.Interfaces.Services;

public interface ITurnoService
{
    Task<TurnoDto> ObtenerPorIdAsync(
        int id,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<TurnoDto>> ObtenerPorPacienteAsync(
        int pacienteId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<TurnoDto>> ObtenerPorMedicoAsync(
        int medicoId,
        DateTime? desde,
        DateTime? hasta,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<TurnoDisponibleDto>> ObtenerDisponiblesAsync(
        int medicoId,
        int especialidadId,
        DateOnly fecha,
        CancellationToken cancellationToken = default);

    Task<TurnoDto> CrearAsync(
        CrearTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<TurnoDto> CancelarAsync(
        int id,
        CancelarTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<TurnoDto> ReprogramarAsync(
        int id,
        ReprogramarTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<TurnoDto> CambiarEstadoAsync(
        int id,
        ActualizarEstadoTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);
}

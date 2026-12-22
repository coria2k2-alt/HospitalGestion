using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Disponibilidades;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IDisponibilidadHorariaService
{
    Task<IReadOnlyList<DisponibilidadHorariaDto>> ObtenerPorMedicoAsync(
        int medicoId,
        bool? soloActivas,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<DisponibilidadHorariaDto> ObtenerPorIdAsync(
        int id,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<DisponibilidadHorariaDto> CrearAsync(
        CrearDisponibilidadHorariaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task<DisponibilidadHorariaDto> ActualizarAsync(
        int id,
        ActualizarDisponibilidadHorariaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);

    Task CambiarEstadoAsync(
        int id,
        bool activa,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);
}

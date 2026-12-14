using HospitalGestion.Application.DTOs.Especialidades;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IEspecialidadService
{
    Task<IReadOnlyList<EspecialidadDto>> ObtenerTodasAsync(
        bool? soloActivas = null,
        CancellationToken cancellationToken = default);

    Task<EspecialidadDto> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);

    Task<EspecialidadDto> CrearAsync(
        CrearEspecialidadRequestDto request,
        CancellationToken cancellationToken = default);

    Task<EspecialidadDto> ActualizarAsync(
        int id,
        ActualizarEspecialidadRequestDto request,
        CancellationToken cancellationToken = default);

    Task CambiarEstadoAsync(int id, bool activa, CancellationToken cancellationToken = default);
}

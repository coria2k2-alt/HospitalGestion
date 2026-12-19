using HospitalGestion.Application.DTOs.Medicos;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IMedicoService
{
    Task<IReadOnlyList<MedicoResumenDto>> ObtenerActivosPorEspecialidadAsync(
        int especialidadId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<MedicoGestionDto>> ObtenerParaGestionAsync(
        CancellationToken cancellationToken = default);
}

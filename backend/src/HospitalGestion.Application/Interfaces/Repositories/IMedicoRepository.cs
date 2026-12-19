using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IMedicoRepository
{
    Task<Medico?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Medico?> ObtenerPorUsuarioIdAsync(int usuarioId, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Medico>> ObtenerActivosPorEspecialidadAsync(
        int especialidadId,
        CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Medico>> ObtenerTodosParaGestionAsync(
        CancellationToken cancellationToken = default);
    Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default);
}

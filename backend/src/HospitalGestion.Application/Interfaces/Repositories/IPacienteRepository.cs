using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Interfaces.Repositories;

public interface IPacienteRepository
{
    Task<Paciente?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<Paciente?> ObtenerPorUsuarioIdAsync(int usuarioId, CancellationToken cancellationToken = default);
    Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default);
}

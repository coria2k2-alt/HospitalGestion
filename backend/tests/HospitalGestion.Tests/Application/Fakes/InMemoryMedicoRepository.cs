using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryMedicoRepository : IMedicoRepository
{
    private readonly List<Medico> _medicos;
    private readonly List<DisponibilidadHoraria> _disponibilidades;

    public InMemoryMedicoRepository(params Medico[] iniciales)
        : this(iniciales, Array.Empty<DisponibilidadHoraria>())
    {
    }

    public InMemoryMedicoRepository(
        IEnumerable<Medico> medicos,
        IEnumerable<DisponibilidadHoraria> disponibilidades)
    {
        _medicos = medicos.ToList();
        _disponibilidades = disponibilidades.ToList();
    }

    public CancellationToken UltimoToken { get; private set; }

    public Task<Medico?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_medicos.FirstOrDefault(m => m.Id == id));
    }

    public Task<Medico?> ObtenerPorUsuarioIdAsync(int usuarioId, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_medicos.FirstOrDefault(m => m.UsuarioId == usuarioId));
    }

    public Task<IReadOnlyList<Medico>> ObtenerActivosPorEspecialidadAsync(
        int especialidadId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<Medico>>(_medicos
            .Where(m => m.Usuario is not null
                && m.Usuario.Estado == EstadoUsuario.Activo
                && _disponibilidades.Any(d =>
                    d.MedicoId == m.Id
                    && d.EspecialidadId == especialidadId
                    && d.Activa))
            .OrderBy(m => m.Id)
            .ToList());
    }

    public Task<IReadOnlyList<Medico>> ObtenerTodosParaGestionAsync(
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult<IReadOnlyList<Medico>>(_medicos
            .OrderBy(m => m.Usuario.Apellido)
            .ThenBy(m => m.Usuario.Nombre)
            .ThenBy(m => m.Id)
            .ToList());
    }

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_medicos.Any(m => m.Id == id));
    }

    private void RegistrarToken(CancellationToken cancellationToken)
    {
        UltimoToken = cancellationToken;
        cancellationToken.ThrowIfCancellationRequested();
    }
}

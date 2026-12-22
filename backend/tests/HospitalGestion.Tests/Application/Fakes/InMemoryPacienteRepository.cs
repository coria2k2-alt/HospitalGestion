using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryPacienteRepository : IPacienteRepository
{
    private readonly List<Paciente> _pacientes;
    private readonly List<(int MedicoId, int PacienteId)> _vinculos = new();

    public InMemoryPacienteRepository(params Paciente[] iniciales)
    {
        _pacientes = iniciales.ToList();
    }

    public CancellationToken UltimoToken { get; private set; }

    public void RegistrarVinculo(int medicoId, int pacienteId)
        => _vinculos.Add((medicoId, pacienteId));

    public Task<Paciente?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_pacientes.FirstOrDefault(p => p.Id == id));
    }

    public Task<Paciente?> ObtenerPorUsuarioIdAsync(int usuarioId, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_pacientes.FirstOrDefault(p => p.UsuarioId == usuarioId));
    }

    public Task<(IReadOnlyList<Paciente> Pacientes, int Total)> ObtenerVinculadosPorMedicoAsync(
        int medicoId,
        string? busqueda,
        int pagina,
        int tamanoPagina,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);

        IEnumerable<Paciente> query = _pacientes.Where(paciente =>
            _vinculos.Any(vinculo =>
                vinculo.MedicoId == medicoId && vinculo.PacienteId == paciente.Id));

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            foreach (var termino in busqueda.Split(
                         ' ',
                         StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                var filtro = termino;
                query = query.Where(paciente =>
                    Contiene(paciente.Usuario?.Nombre, filtro)
                    || Contiene(paciente.Usuario?.Apellido, filtro)
                    || Contiene(paciente.Usuario?.Dni, filtro)
                    || Contiene(paciente.Usuario?.Email, filtro));
            }
        }

        var ordenados = query
            .OrderBy(paciente => paciente.Usuario?.Apellido)
            .ThenBy(paciente => paciente.Usuario?.Nombre)
            .ThenBy(paciente => paciente.Id)
            .ToList();

        var total = ordenados.Count;
        var pacientes = ordenados
            .Skip((pagina - 1) * tamanoPagina)
            .Take(tamanoPagina)
            .ToList();

        return Task.FromResult<(IReadOnlyList<Paciente>, int)>((pacientes, total));
    }

    public Task<bool> EstaVinculadoConMedicoAsync(
        int pacienteId,
        int medicoId,
        CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_vinculos.Any(vinculo =>
            vinculo.MedicoId == medicoId && vinculo.PacienteId == pacienteId));
    }

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default)
    {
        RegistrarToken(cancellationToken);
        return Task.FromResult(_pacientes.Any(p => p.Id == id));
    }

    private static bool Contiene(string? valor, string filtro)
        => valor?.Contains(filtro, StringComparison.OrdinalIgnoreCase) == true;

    private void RegistrarToken(CancellationToken cancellationToken)
    {
        UltimoToken = cancellationToken;
        cancellationToken.ThrowIfCancellationRequested();
    }
}

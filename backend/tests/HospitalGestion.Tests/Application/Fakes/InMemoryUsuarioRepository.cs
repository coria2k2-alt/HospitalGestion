using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Tests.Application.Fakes;

public class InMemoryUsuarioRepository : IUsuarioRepository
{
    private readonly List<Usuario> _usuarios;

    public InMemoryUsuarioRepository(params Usuario[] iniciales)
    {
        _usuarios = iniciales.ToList();
    }

    public IReadOnlyList<Usuario> Usuarios => _usuarios;

    public Task<Usuario?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
        => Task.FromResult(_usuarios.FirstOrDefault(u => u.Id == id));

    public Task<Usuario?> ObtenerPorEmailAsync(string email, CancellationToken cancellationToken = default)
        => Task.FromResult(_usuarios.FirstOrDefault(u =>
            string.Equals(u.Email, email, StringComparison.OrdinalIgnoreCase)));

    public Task<Usuario?> ObtenerPorDniAsync(string dni, CancellationToken cancellationToken = default)
        => Task.FromResult(_usuarios.FirstOrDefault(u =>
            string.Equals(u.Dni, dni, StringComparison.OrdinalIgnoreCase)));

    public Task<bool> ExisteEmailAsync(string email, CancellationToken cancellationToken = default)
        => Task.FromResult(_usuarios.Any(u =>
            string.Equals(u.Email, email, StringComparison.OrdinalIgnoreCase)));

    public Task<bool> ExisteDniAsync(string dni, CancellationToken cancellationToken = default)
        => Task.FromResult(_usuarios.Any(u =>
            string.Equals(u.Dni, dni, StringComparison.OrdinalIgnoreCase)));

    public Task<IReadOnlyList<Usuario>> ObtenerTodosAsync(CancellationToken cancellationToken = default)
        => Task.FromResult<IReadOnlyList<Usuario>>(_usuarios.ToList());

    public Task<Usuario> AgregarAsync(Usuario usuario, CancellationToken cancellationToken = default)
    {
        if (usuario.Id == 0)
        {
            usuario.Id = _usuarios.Count == 0 ? 1 : _usuarios.Max(u => u.Id) + 1;
        }

        _usuarios.Add(usuario);
        return Task.FromResult(usuario);
    }

    public Task ActualizarAsync(Usuario usuario, CancellationToken cancellationToken = default)
        => Task.CompletedTask;

    public Task EliminarAsync(Usuario usuario, CancellationToken cancellationToken = default)
    {
        _usuarios.Remove(usuario);
        return Task.CompletedTask;
    }
}

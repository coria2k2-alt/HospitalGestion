using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class UsuarioRepository : IUsuarioRepository
{
    private readonly AppDbContext _context;

    public UsuarioRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<Usuario?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Usuarios
            .Include(usuario => usuario.Rol)
            .Include(usuario => usuario.Administrador)
            .Include(usuario => usuario.Medico)
                .ThenInclude(medico => medico!.Especialidad)
            .Include(usuario => usuario.Paciente)
            .FirstOrDefaultAsync(usuario => usuario.Id == id, cancellationToken);

    public Task<Usuario?> ObtenerPorEmailAsync(string email, CancellationToken cancellationToken = default) =>
        _context.Usuarios
            .Include(usuario => usuario.Rol)
            .FirstOrDefaultAsync(usuario => usuario.Email == email, cancellationToken);

    public Task<Usuario?> ObtenerPorDniAsync(string dni, CancellationToken cancellationToken = default) =>
        _context.Usuarios
            .Include(usuario => usuario.Rol)
            .FirstOrDefaultAsync(usuario => usuario.Dni == dni, cancellationToken);

    public Task<bool> ExisteEmailAsync(string email, CancellationToken cancellationToken = default) =>
        _context.Usuarios.AnyAsync(usuario => usuario.Email == email, cancellationToken);

    public Task<bool> ExisteDniAsync(string dni, CancellationToken cancellationToken = default) =>
        _context.Usuarios.AnyAsync(usuario => usuario.Dni == dni, cancellationToken);

    public async Task<IReadOnlyList<Usuario>> ObtenerTodosAsync(CancellationToken cancellationToken = default) =>
        await _context.Usuarios
            .AsNoTracking()
            .Include(usuario => usuario.Medico)
                .ThenInclude(medico => medico!.Especialidad)
            .ToListAsync(cancellationToken);

    public async Task<Usuario> AgregarAsync(Usuario usuario, CancellationToken cancellationToken = default)
    {
        _context.Usuarios.Add(usuario);
        await GuardarCambiosAsync(cancellationToken);
        return usuario;
    }

    public async Task ActualizarAsync(Usuario usuario, CancellationToken cancellationToken = default)
    {
        if (_context.Entry(usuario).State == EntityState.Detached)
        {
            _context.Usuarios.Update(usuario);
        }

        await GuardarCambiosAsync(cancellationToken);
    }

    public async Task EliminarAsync(Usuario usuario, CancellationToken cancellationToken = default)
    {
        _context.Usuarios.Remove(usuario);
        await GuardarCambiosAsync(cancellationToken);
    }

    private async Task GuardarCambiosAsync(CancellationToken cancellationToken)
    {
        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("Ya existe un usuario con el email, DNI o matrícula indicados.");
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeClaveForanea(ex))
        {
            throw new ConflictException(
                "No se puede eliminar el usuario porque tiene turnos o disponibilidades asociadas.");
        }
    }
}

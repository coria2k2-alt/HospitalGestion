using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class RolRepository : IRolRepository
{
    private readonly AppDbContext _context;

    public RolRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<Rol?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Roles.FirstOrDefaultAsync(rol => rol.Id == id, cancellationToken);

    public Task<Rol?> ObtenerPorNombreAsync(string nombre, CancellationToken cancellationToken = default) =>
        _context.Roles.FirstOrDefaultAsync(rol => rol.Nombre == nombre, cancellationToken);

    public async Task<IReadOnlyList<Rol>> ObtenerTodosAsync(CancellationToken cancellationToken = default) =>
        await _context.Roles
            .AsNoTracking()
            .ToListAsync(cancellationToken);
}

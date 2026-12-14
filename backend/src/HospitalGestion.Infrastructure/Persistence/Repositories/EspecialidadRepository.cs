using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class EspecialidadRepository : IEspecialidadRepository
{
    private readonly AppDbContext _context;

    public EspecialidadRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<IReadOnlyList<Especialidad>> ObtenerTodasAsync(
        bool? soloActivas = null,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Especialidades.AsNoTracking();

        if (soloActivas.HasValue)
        {
            query = query.Where(especialidad => especialidad.Activa == soloActivas.Value);
        }

        return await query
            .OrderBy(especialidad => especialidad.Nombre)
            .ToListAsync(cancellationToken);
    }

    public Task<Especialidad?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Especialidades.FirstOrDefaultAsync(especialidad => especialidad.Id == id, cancellationToken);

    public Task<bool> ExisteNombreAsync(
        string nombre,
        int? excluirId = null,
        CancellationToken cancellationToken = default) =>
        _context.Especialidades.AnyAsync(
            especialidad => especialidad.Nombre == nombre
                && (!excluirId.HasValue || especialidad.Id != excluirId.Value),
            cancellationToken);

    public async Task<Especialidad> AgregarAsync(
        Especialidad especialidad,
        CancellationToken cancellationToken = default)
    {
        _context.Especialidades.Add(especialidad);

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
            return especialidad;
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("Ya existe una especialidad con el nombre indicado.");
        }
    }

    public async Task ActualizarAsync(
        Especialidad especialidad,
        CancellationToken cancellationToken = default)
    {
        if (_context.Entry(especialidad).State == EntityState.Detached)
        {
            _context.Especialidades.Update(especialidad);
        }

        try
        {
            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("Ya existe una especialidad con el nombre indicado.");
        }
    }
}

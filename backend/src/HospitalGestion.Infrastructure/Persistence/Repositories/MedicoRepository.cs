using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class MedicoRepository : IMedicoRepository
{
    private readonly AppDbContext _context;

    public MedicoRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<Medico?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Medicos
            .Include(medico => medico.Usuario)
            .FirstOrDefaultAsync(medico => medico.Id == id, cancellationToken);

    public Task<Medico?> ObtenerPorUsuarioIdAsync(
        int usuarioId,
        CancellationToken cancellationToken = default) =>
        _context.Medicos
            .Include(medico => medico.Usuario)
            .FirstOrDefaultAsync(medico => medico.UsuarioId == usuarioId, cancellationToken);

    public async Task<IReadOnlyList<Medico>> ObtenerActivosPorEspecialidadAsync(
        int especialidadId,
        CancellationToken cancellationToken = default)
    {
        return await _context.Medicos
            .AsNoTracking()
            .Include(medico => medico.Usuario)
            .Where(medico => medico.Usuario.Estado == EstadoUsuario.Activo
                && _context.DisponibilidadesHorarias.Any(disponibilidad =>
                    disponibilidad.MedicoId == medico.Id
                    && disponibilidad.EspecialidadId == especialidadId
                    && disponibilidad.Activa))
            .OrderBy(medico => medico.Usuario.Apellido)
            .ThenBy(medico => medico.Usuario.Nombre)
            .ThenBy(medico => medico.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Medico>> ObtenerTodosParaGestionAsync(
        CancellationToken cancellationToken = default)
    {
        return await _context.Medicos
            .AsNoTracking()
            .Include(medico => medico.Usuario)
            .Include(medico => medico.Especialidad)
            .OrderBy(medico => medico.Usuario.Apellido)
            .ThenBy(medico => medico.Usuario.Nombre)
            .ThenBy(medico => medico.Id)
            .ToListAsync(cancellationToken);
    }

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Medicos.AnyAsync(medico => medico.Id == id, cancellationToken);
}

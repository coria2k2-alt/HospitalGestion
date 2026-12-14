using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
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

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Medicos.AnyAsync(medico => medico.Id == id, cancellationToken);
}

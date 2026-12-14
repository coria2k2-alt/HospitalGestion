using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class PacienteRepository : IPacienteRepository
{
    private readonly AppDbContext _context;

    public PacienteRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<Paciente?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Pacientes
            .Include(paciente => paciente.Usuario)
            .FirstOrDefaultAsync(paciente => paciente.Id == id, cancellationToken);

    public Task<Paciente?> ObtenerPorUsuarioIdAsync(
        int usuarioId,
        CancellationToken cancellationToken = default) =>
        _context.Pacientes
            .Include(paciente => paciente.Usuario)
            .FirstOrDefaultAsync(paciente => paciente.UsuarioId == usuarioId, cancellationToken);

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Pacientes.AnyAsync(paciente => paciente.Id == id, cancellationToken);
}

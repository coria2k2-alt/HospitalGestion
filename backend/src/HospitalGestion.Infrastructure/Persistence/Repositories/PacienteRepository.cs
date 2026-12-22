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

    public async Task<(IReadOnlyList<Paciente> Pacientes, int Total)> ObtenerVinculadosPorMedicoAsync(
        int medicoId,
        string? busqueda,
        int pagina,
        int tamanoPagina,
        CancellationToken cancellationToken = default)
    {
        var query = _context.Pacientes
            .AsNoTracking()
            .Include(paciente => paciente.Usuario)
            .Where(paciente =>
                _context.Turnos.Any(turno =>
                    turno.MedicoId == medicoId
                    && turno.PacienteId == paciente.Id)
                || _context.AtencionesMedicas.Any(atencion =>
                    atencion.MedicoId == medicoId
                    && atencion.PacienteId == paciente.Id));

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            foreach (var termino in busqueda.Split(
                         ' ',
                         StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries))
            {
                var filtro = termino;
                query = query.Where(paciente =>
                    paciente.Usuario.Nombre.Contains(filtro)
                    || paciente.Usuario.Apellido.Contains(filtro)
                    || paciente.Usuario.Dni.Contains(filtro)
                    || paciente.Usuario.Email.Contains(filtro));
            }
        }

        var total = await query.CountAsync(cancellationToken);
        var pacientes = await query
            .OrderBy(paciente => paciente.Usuario.Apellido)
            .ThenBy(paciente => paciente.Usuario.Nombre)
            .ThenBy(paciente => paciente.Id)
            .Skip((pagina - 1) * tamanoPagina)
            .Take(tamanoPagina)
            .ToListAsync(cancellationToken);

        return (pacientes, total);
    }

    public async Task<bool> EstaVinculadoConMedicoAsync(
        int pacienteId,
        int medicoId,
        CancellationToken cancellationToken = default)
    {
        var tieneTurno = await _context.Turnos.AnyAsync(
            turno => turno.MedicoId == medicoId && turno.PacienteId == pacienteId,
            cancellationToken);

        if (tieneTurno)
        {
            return true;
        }

        return await _context.AtencionesMedicas.AnyAsync(
            atencion => atencion.MedicoId == medicoId && atencion.PacienteId == pacienteId,
            cancellationToken);
    }

    public Task<bool> ExisteAsync(int id, CancellationToken cancellationToken = default) =>
        _context.Pacientes.AnyAsync(paciente => paciente.Id == id, cancellationToken);
}

using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class RecetaMedicaRepository : IRecetaMedicaRepository
{
    private readonly AppDbContext _context;

    public RecetaMedicaRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<RecetaMedica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        ConDetalle().FirstOrDefaultAsync(receta => receta.Id == id, cancellationToken);

    public Task<RecetaMedica?> ObtenerPorAtencionAsync(int atencionMedicaId, CancellationToken cancellationToken = default) =>
        ConDetalle().FirstOrDefaultAsync(receta => receta.AtencionMedicaId == atencionMedicaId, cancellationToken);

    public async Task<IReadOnlyList<RecetaMedica>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default) =>
        await ConDetalle()
            .AsNoTracking()
            .Where(receta => receta.PacienteId == pacienteId)
            .OrderByDescending(receta => receta.FechaEmision)
            .ThenByDescending(receta => receta.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<RecetaMedica>> ObtenerPorMedicoAsync(
        int medicoId,
        CancellationToken cancellationToken = default) =>
        await ConDetalle()
            .AsNoTracking()
            .Where(receta => receta.MedicoId == medicoId)
            .OrderByDescending(receta => receta.FechaEmision)
            .ThenByDescending(receta => receta.Id)
            .ToListAsync(cancellationToken);

    public async Task<RecetaMedica> AgregarAsync(RecetaMedica receta, CancellationToken cancellationToken = default)
    {
        try
        {
            _context.RecetasMedicas.Add(receta);
            await _context.SaveChangesAsync(cancellationToken);
            return receta;
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeClaveForanea(ex))
        {
            throw new ConflictException("La receta hace referencia a datos inexistentes o inválidos.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException("La operación fue modificada simultáneamente. Volvé a intentar.");
        }
    }

    private IQueryable<RecetaMedica> ConDetalle() =>
        _context.RecetasMedicas
            .Include(receta => receta.Items)
            .Include(receta => receta.Medico)
                .ThenInclude(medico => medico.Usuario)
            .Include(receta => receta.Paciente)
                .ThenInclude(paciente => paciente.Usuario);
}

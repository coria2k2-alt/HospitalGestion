using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class EntradaHistoriaClinicaRepository : IEntradaHistoriaClinicaRepository
{
    private readonly AppDbContext _context;

    public EntradaHistoriaClinicaRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<EntradaHistoriaClinica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        _context.EntradasHistoriaClinica
            .AsNoTracking()
            .FirstOrDefaultAsync(entrada => entrada.Id == id, cancellationToken);

    public async Task<IReadOnlyList<EntradaHistoriaClinica>> ObtenerPorAtencionAsync(
        int atencionMedicaId,
        CancellationToken cancellationToken = default) =>
        await _context.EntradasHistoriaClinica
            .AsNoTracking()
            .Where(entrada => entrada.AtencionMedicaId == atencionMedicaId)
            .OrderByDescending(entrada => entrada.FechaCreacion)
            .ThenByDescending(entrada => entrada.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<EntradaHistoriaClinica>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default) =>
        await _context.EntradasHistoriaClinica
            .AsNoTracking()
            .Where(entrada => entrada.PacienteId == pacienteId)
            .OrderByDescending(entrada => entrada.FechaCreacion)
            .ThenByDescending(entrada => entrada.Id)
            .ToListAsync(cancellationToken);

    public async Task<EntradaHistoriaClinica> AgregarAsync(EntradaHistoriaClinica entrada, CancellationToken cancellationToken = default)
    {
        try
        {
            _context.EntradasHistoriaClinica.Add(entrada);
            await _context.SaveChangesAsync(cancellationToken);
            return entrada;
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeClaveForanea(ex))
        {
            throw new ConflictException("La entrada de historia clínica hace referencia a datos inexistentes o inválidos.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException("La operación fue modificada simultáneamente. Volvé a intentar.");
        }
    }
}

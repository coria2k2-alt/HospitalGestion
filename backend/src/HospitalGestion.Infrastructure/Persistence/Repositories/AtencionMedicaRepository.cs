using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class AtencionMedicaRepository : IAtencionMedicaRepository
{
    private readonly AppDbContext _context;

    public AtencionMedicaRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<AtencionMedica?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        ConDetalle().FirstOrDefaultAsync(atencion => atencion.Id == id, cancellationToken);

    public Task<AtencionMedica?> ObtenerPorTurnoIdAsync(int turnoId, CancellationToken cancellationToken = default) =>
        ConDetalle().FirstOrDefaultAsync(atencion => atencion.TurnoId == turnoId, cancellationToken);

    public async Task<IReadOnlyList<AtencionMedica>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default) =>
        await ConDetalle()
            .AsNoTracking()
            .Where(atencion => atencion.PacienteId == pacienteId)
            .OrderByDescending(atencion => atencion.FechaCreacion)
            .ThenByDescending(atencion => atencion.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<AtencionMedica>> ObtenerPorMedicoAsync(
        int medicoId,
        CancellationToken cancellationToken = default) =>
        await ConDetalle()
            .AsNoTracking()
            .Where(atencion => atencion.MedicoId == medicoId)
            .OrderByDescending(atencion => atencion.FechaCreacion)
            .ThenByDescending(atencion => atencion.Id)
            .ToListAsync(cancellationToken);

    public async Task<AtencionMedica> AgregarAsync(AtencionMedica atencion, CancellationToken cancellationToken = default)
    {
        try
        {
            _context.AtencionesMedicas.Add(atencion);
            await _context.SaveChangesAsync(cancellationToken);
            return atencion;
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("Ya existe una atención médica para este turno.");
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeClaveForanea(ex))
        {
            throw new ConflictException("La atención hace referencia a datos inexistentes o inválidos.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException("La operación fue modificada simultáneamente. Volvé a intentar.");
        }
    }

    public async Task ActualizarAsync(AtencionMedica atencion, CancellationToken cancellationToken = default)
    {
        try
        {
            if (_context.Entry(atencion).State == EntityState.Detached)
            {
                _context.AtencionesMedicas.Update(atencion);
            }

            await _context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException("La atención fue modificada simultáneamente. Volvé a intentar la operación.");
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeClaveForanea(ex))
        {
            throw new ConflictException("La atención hace referencia a datos inexistentes o inválidos.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException("La operación fue modificada simultáneamente. Volvé a intentar.");
        }
    }

    private IQueryable<AtencionMedica> ConDetalle() =>
        _context.AtencionesMedicas
            .Include(atencion => atencion.Turno)
            .Include(atencion => atencion.Medico)
                .ThenInclude(medico => medico.Usuario)
            .Include(atencion => atencion.Paciente)
                .ThenInclude(paciente => paciente.Usuario);
}

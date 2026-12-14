using System.Data;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class TurnoRepository : ITurnoRepository
{
    private readonly AppDbContext _context;

    public TurnoRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<Turno?> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default) =>
        ConDetalle().FirstOrDefaultAsync(turno => turno.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Turno>> ObtenerPorPacienteAsync(
        int pacienteId,
        CancellationToken cancellationToken = default) =>
        await ConDetalle()
            .AsNoTracking()
            .Where(turno => turno.PacienteId == pacienteId)
            .OrderByDescending(turno => turno.FechaHoraInicio)
            .ThenByDescending(turno => turno.Id)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<Turno>> ObtenerPorMedicoAsync(
        int medicoId,
        DateTime? desde = null,
        DateTime? hasta = null,
        CancellationToken cancellationToken = default)
    {
        var query = ConDetalle()
            .AsNoTracking()
            .Where(turno => turno.MedicoId == medicoId);

        if (desde.HasValue)
        {
            query = query.Where(turno => turno.FechaHoraInicio >= desde.Value);
        }

        if (hasta.HasValue)
        {
            query = query.Where(turno => turno.FechaHoraInicio <= hasta.Value);
        }

        return await query
            .OrderBy(turno => turno.FechaHoraInicio)
            .ThenBy(turno => turno.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<Turno>> ObtenerPorMedicoYRangoAsync(
        int medicoId,
        DateTime desde,
        DateTime hasta,
        CancellationToken cancellationToken = default) =>
        await _context.Turnos
            .AsNoTracking()
            .Where(turno => turno.MedicoId == medicoId
                && turno.FechaHoraInicio < hasta
                && turno.FechaHoraFin > desde)
            .OrderBy(turno => turno.FechaHoraInicio)
            .ToListAsync(cancellationToken);

    public Task<bool> ExisteSuperposicionAsync(
        int medicoId,
        DateTime fechaHoraInicio,
        DateTime fechaHoraFin,
        int? excluirId = null,
        CancellationToken cancellationToken = default) =>
        _context.Turnos.AnyAsync(
            turno => turno.MedicoId == medicoId
                && turno.Estado != EstadoTurno.Cancelado
                && (!excluirId.HasValue || turno.Id != excluirId.Value)
                && turno.FechaHoraInicio < fechaHoraFin
                && fechaHoraInicio < turno.FechaHoraFin,
            cancellationToken);

    public async Task<Turno> AgregarAsync(Turno turno, CancellationToken cancellationToken = default)
    {
        await using var transaccion = await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

        try
        {
            if (await ExisteSuperposicionAsync(
                    turno.MedicoId,
                    turno.FechaHoraInicio,
                    turno.FechaHoraFin,
                    cancellationToken: cancellationToken))
            {
                throw new ConflictException("Ya existe un turno en el horario indicado.");
            }

            _context.Turnos.Add(turno);
            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);

            return turno;
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException(
                "El turno fue modificado simultáneamente. Volvé a intentar la operación.");
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("Ya existe un turno en el horario indicado.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException(
                "La agenda fue modificada simultáneamente. Volvé a intentar la operación.");
        }
    }

    public async Task ActualizarAsync(Turno turno, CancellationToken cancellationToken = default)
    {
        var entrada = _context.Entry(turno);
        var cambioHorario = entrada.State == EntityState.Detached
            || entrada.Property(t => t.FechaHoraInicio).OriginalValue != turno.FechaHoraInicio
            || entrada.Property(t => t.FechaHoraFin).OriginalValue != turno.FechaHoraFin;

        await using var transaccion = await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

        try
        {
            if (cambioHorario
                && turno.Estado != EstadoTurno.Cancelado
                && await ExisteSuperposicionAsync(
                    turno.MedicoId,
                    turno.FechaHoraInicio,
                    turno.FechaHoraFin,
                    turno.Id,
                    cancellationToken))
            {
                throw new ConflictException("Ya existe un turno en el horario indicado.");
            }

            if (entrada.State == EntityState.Detached)
            {
                _context.Turnos.Update(turno);
            }

            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new ConflictException(
                "El turno fue modificado simultáneamente. Volvé a intentar la operación.");
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("Ya existe un turno en el horario indicado.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException(
                "La agenda fue modificada simultáneamente. Volvé a intentar la operación.");
        }
    }

    private IQueryable<Turno> ConDetalle() =>
        _context.Turnos
            .Include(turno => turno.Medico)
                .ThenInclude(medico => medico.Usuario)
            .Include(turno => turno.Paciente)
                .ThenInclude(paciente => paciente.Usuario)
            .Include(turno => turno.Especialidad);
}

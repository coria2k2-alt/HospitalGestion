using System.Data;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Repositories;

public class DisponibilidadHorariaRepository : IDisponibilidadHorariaRepository
{
    private readonly AppDbContext _context;

    public DisponibilidadHorariaRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<DisponibilidadHoraria?> ObtenerPorIdAsync(
        int id,
        CancellationToken cancellationToken = default) =>
        _context.DisponibilidadesHorarias
            .Include(disponibilidad => disponibilidad.Especialidad)
            .FirstOrDefaultAsync(disponibilidad => disponibilidad.Id == id, cancellationToken);

    public async Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerPorMedicoAsync(
        int medicoId,
        bool? soloActivas = null,
        CancellationToken cancellationToken = default)
    {
        var query = _context.DisponibilidadesHorarias
            .AsNoTracking()
            .Include(disponibilidad => disponibilidad.Especialidad)
            .Where(disponibilidad => disponibilidad.MedicoId == medicoId);

        if (soloActivas.HasValue)
        {
            query = query.Where(disponibilidad => disponibilidad.Activa == soloActivas.Value);
        }

        return await query
            .OrderBy(disponibilidad => disponibilidad.Dia)
            .ThenBy(disponibilidad => disponibilidad.HoraInicio)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerPorMedicoYDiaAsync(
        int medicoId,
        DiaSemana dia,
        CancellationToken cancellationToken = default) =>
        await _context.DisponibilidadesHorarias
            .AsNoTracking()
            .Include(disponibilidad => disponibilidad.Especialidad)
            .Where(disponibilidad => disponibilidad.MedicoId == medicoId && disponibilidad.Dia == dia)
            .OrderBy(disponibilidad => disponibilidad.HoraInicio)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DisponibilidadHoraria>> ObtenerTodasActivasAsync(
        CancellationToken cancellationToken = default) =>
        await _context.DisponibilidadesHorarias
            .AsNoTracking()
            .Where(disponibilidad => disponibilidad.Activa)
            .ToListAsync(cancellationToken);

    public Task<bool> ExisteSuperposicionAsync(
        int medicoId,
        DiaSemana dia,
        TimeOnly horaInicio,
        TimeOnly horaFin,
        int? excluirId = null,
        CancellationToken cancellationToken = default) =>
        _context.DisponibilidadesHorarias.AnyAsync(
            disponibilidad => disponibilidad.MedicoId == medicoId
                && disponibilidad.Dia == dia
                && disponibilidad.Activa
                && (!excluirId.HasValue || disponibilidad.Id != excluirId.Value)
                && disponibilidad.HoraInicio < horaFin
                && horaInicio < disponibilidad.HoraFin,
            cancellationToken);

    public async Task<DisponibilidadHoraria> AgregarAsync(
        DisponibilidadHoraria disponibilidad,
        CancellationToken cancellationToken = default)
    {
        await using var transaccion = await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

        try
        {
            if (disponibilidad.Activa && await ExisteSuperposicionAsync(
                    disponibilidad.MedicoId,
                    disponibilidad.Dia,
                    disponibilidad.HoraInicio,
                    disponibilidad.HoraFin,
                    cancellationToken: cancellationToken))
            {
                throw new ConflictException("La disponibilidad se superpone con otra franja activa del médico.");
            }

            _context.DisponibilidadesHorarias.Add(disponibilidad);
            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);

            return disponibilidad;
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("La disponibilidad entra en conflicto con otra franja existente.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException(
                "La agenda fue modificada simultáneamente. Volvé a intentar la operación.");
        }
    }

    public async Task ActualizarAsync(
        DisponibilidadHoraria disponibilidad,
        CancellationToken cancellationToken = default)
    {
        await using var transaccion = await _context.Database.BeginTransactionAsync(
            IsolationLevel.Serializable,
            cancellationToken);

        try
        {
            if (disponibilidad.Activa && await ExisteSuperposicionAsync(
                    disponibilidad.MedicoId,
                    disponibilidad.Dia,
                    disponibilidad.HoraInicio,
                    disponibilidad.HoraFin,
                    disponibilidad.Id,
                    cancellationToken))
            {
                throw new ConflictException("La disponibilidad se superpone con otra franja activa del médico.");
            }

            if (_context.Entry(disponibilidad).State == EntityState.Detached)
            {
                _context.DisponibilidadesHorarias.Update(disponibilidad);
            }

            await _context.SaveChangesAsync(cancellationToken);
            await transaccion.CommitAsync(cancellationToken);
        }
        catch (DbUpdateException ex) when (SqlServerErrorHelper.EsViolacionDeUnicidad(ex))
        {
            throw new ConflictException("La disponibilidad entra en conflicto con otra franja existente.");
        }
        catch (Exception ex) when (SqlServerErrorHelper.EsDeadlock(ex))
        {
            throw new ConflictException(
                "La agenda fue modificada simultáneamente. Volvé a intentar la operación.");
        }
    }
}

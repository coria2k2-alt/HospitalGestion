using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Disponibilidades;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Application.Services;

public class DisponibilidadHorariaService : IDisponibilidadHorariaService
{
    private readonly IDisponibilidadHorariaRepository _disponibilidadRepository;
    private readonly IEspecialidadRepository _especialidadRepository;
    private readonly IMedicoRepository _medicoRepository;

    public DisponibilidadHorariaService(
        IDisponibilidadHorariaRepository disponibilidadRepository,
        IEspecialidadRepository especialidadRepository,
        IMedicoRepository medicoRepository)
    {
        _disponibilidadRepository = disponibilidadRepository;
        _especialidadRepository = especialidadRepository;
        _medicoRepository = medicoRepository;
    }

    public async Task<IReadOnlyList<DisponibilidadHorariaDto>> ObtenerPorMedicoAsync(
        int medicoId,
        bool? soloActivas,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        await ValidarPermisoParaMedicoAsync(medicoId, solicitante, cancellationToken);

        var disponibilidades = await _disponibilidadRepository.ObtenerPorMedicoAsync(
            medicoId,
            soloActivas,
            cancellationToken);

        return disponibilidades.Select(DisponibilidadHorariaMapper.ToDto).ToList();
    }

    public async Task<DisponibilidadHorariaDto> ObtenerPorIdAsync(
        int id,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var disponibilidad = await _disponibilidadRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró la disponibilidad indicada.");

        await ValidarPermisoParaMedicoAsync(disponibilidad.MedicoId, solicitante, cancellationToken);

        return DisponibilidadHorariaMapper.ToDto(disponibilidad);
    }

    public async Task<DisponibilidadHorariaDto> CrearAsync(
        CrearDisponibilidadHorariaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        ValidarDia(request.Dia);
        await ValidarPermisoParaMedicoAsync(request.MedicoId, solicitante, cancellationToken);

        var medico = await _medicoRepository.ObtenerPorIdAsync(request.MedicoId, cancellationToken)
            ?? throw new NotFoundException("No se encontró el médico indicado.");

        if (medico.Usuario is not null && medico.Usuario.Estado != EstadoUsuario.Activo)
        {
            throw new ValidationException("El médico indicado no está activo.");
        }

        var especialidad = await ObtenerEspecialidadActivaAsync(request.EspecialidadId, cancellationToken);

        ValidarRango(request.HoraInicio, request.HoraFin, especialidad);

        if (request.Activa
            && await _disponibilidadRepository.ExisteSuperposicionAsync(
                request.MedicoId,
                request.Dia,
                request.HoraInicio,
                request.HoraFin,
                cancellationToken: cancellationToken))
        {
            throw new ConflictException("La disponibilidad se superpone con otra franja activa del médico.");
        }

        var disponibilidad = new DisponibilidadHoraria
        {
            MedicoId = request.MedicoId,
            Medico = medico,
            EspecialidadId = especialidad.Id,
            Especialidad = especialidad,
            Dia = request.Dia,
            HoraInicio = request.HoraInicio,
            HoraFin = request.HoraFin,
            Activa = request.Activa
        };

        var creada = await _disponibilidadRepository.AgregarAsync(disponibilidad, cancellationToken);

        return DisponibilidadHorariaMapper.ToDto(creada);
    }

    public async Task<DisponibilidadHorariaDto> ActualizarAsync(
        int id,
        ActualizarDisponibilidadHorariaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var disponibilidad = await _disponibilidadRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró la disponibilidad indicada.");

        ValidarDia(request.Dia);
        await ValidarPermisoParaMedicoAsync(disponibilidad.MedicoId, solicitante, cancellationToken);

        var especialidad = await ObtenerEspecialidadActivaAsync(request.EspecialidadId, cancellationToken);

        ValidarRango(request.HoraInicio, request.HoraFin, especialidad);

        if (request.Activa
            && await _disponibilidadRepository.ExisteSuperposicionAsync(
                disponibilidad.MedicoId,
                request.Dia,
                request.HoraInicio,
                request.HoraFin,
                id,
                cancellationToken))
        {
            throw new ConflictException("La disponibilidad se superpone con otra franja activa del médico.");
        }

        disponibilidad.EspecialidadId = especialidad.Id;
        disponibilidad.Especialidad = especialidad;
        disponibilidad.Dia = request.Dia;
        disponibilidad.HoraInicio = request.HoraInicio;
        disponibilidad.HoraFin = request.HoraFin;
        disponibilidad.Activa = request.Activa;

        await _disponibilidadRepository.ActualizarAsync(disponibilidad, cancellationToken);

        return DisponibilidadHorariaMapper.ToDto(disponibilidad);
    }

    public async Task CambiarEstadoAsync(
        int id,
        bool activa,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var disponibilidad = await _disponibilidadRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró la disponibilidad indicada.");

        await ValidarPermisoParaMedicoAsync(disponibilidad.MedicoId, solicitante, cancellationToken);

        if (activa
            && await _disponibilidadRepository.ExisteSuperposicionAsync(
                disponibilidad.MedicoId,
                disponibilidad.Dia,
                disponibilidad.HoraInicio,
                disponibilidad.HoraFin,
                disponibilidad.Id,
                cancellationToken))
        {
            throw new ConflictException("La disponibilidad se superpone con otra franja activa del médico.");
        }

        disponibilidad.Activa = activa;

        await _disponibilidadRepository.ActualizarAsync(disponibilidad, cancellationToken);
    }

    private async Task ValidarPermisoParaMedicoAsync(
        int medicoId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsAdministrador)
        {
            return;
        }

        if (!solicitante.EsMedico)
        {
            throw new ForbiddenException("No tiene permiso para gestionar la disponibilidad de un médico.");
        }

        var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);

        if (medico is null || medico.Id != medicoId)
        {
            throw new ForbiddenException("No tiene permiso para gestionar la disponibilidad de otro médico.");
        }
    }

    private async Task<Especialidad> ObtenerEspecialidadActivaAsync(
        int especialidadId,
        CancellationToken cancellationToken)
    {
        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(especialidadId, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        if (!especialidad.Activa)
        {
            throw new ValidationException("La especialidad indicada no está activa.");
        }

        return especialidad;
    }

    private static void ValidarDia(DiaSemana dia)
    {
        if (!Enum.IsDefined(dia))
        {
            throw new ValidationException("El día indicado no es válido.");
        }
    }

    private static void ValidarRango(TimeOnly horaInicio, TimeOnly horaFin, Especialidad especialidad)
    {
        if (!ReglasHorarias.RangoValido(horaInicio, horaFin))
        {
            throw new ValidationException("La hora de inicio debe ser anterior a la hora de fin.");
        }

        var duracionFranja = (horaFin.ToTimeSpan() - horaInicio.ToTimeSpan()).TotalMinutes;

        if (duracionFranja < especialidad.DuracionTurnoMinutos)
        {
            throw new ValidationException(
                $"La franja debe permitir al menos un turno de {especialidad.DuracionTurnoMinutos} minutos.");
        }
    }
}

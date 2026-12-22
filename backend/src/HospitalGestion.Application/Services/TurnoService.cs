using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Turnos;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Interfaces.Time;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Application.Services;

public class TurnoService : ITurnoService
{
    private const int LongitudMaximaMotivoConsulta = 500;
    private const int LongitudMaximaMotivoCancelacion = 500;
    private const int LongitudMaximaObservaciones = 1000;

    private readonly ITurnoRepository _turnoRepository;
    private readonly IDisponibilidadHorariaRepository _disponibilidadRepository;
    private readonly IEspecialidadRepository _especialidadRepository;
    private readonly IMedicoRepository _medicoRepository;
    private readonly IPacienteRepository _pacienteRepository;
    private readonly IRelojHospitalario _reloj;

    public TurnoService(
        ITurnoRepository turnoRepository,
        IDisponibilidadHorariaRepository disponibilidadRepository,
        IEspecialidadRepository especialidadRepository,
        IMedicoRepository medicoRepository,
        IPacienteRepository pacienteRepository,
        IRelojHospitalario reloj)
    {
        _turnoRepository = turnoRepository;
        _disponibilidadRepository = disponibilidadRepository;
        _especialidadRepository = especialidadRepository;
        _medicoRepository = medicoRepository;
        _pacienteRepository = pacienteRepository;
        _reloj = reloj;
    }

    public async Task<TurnoDto> ObtenerPorIdAsync(
        int id,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var turno = await _turnoRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el turno indicado.");

        await ValidarAccesoAlTurnoAsync(turno, solicitante, cancellationToken);

        return TurnoMapper.ToDto(turno);
    }

    public async Task<IReadOnlyList<TurnoDto>> ObtenerPorPacienteAsync(
        int pacienteId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(
                solicitante.UsuarioId,
                cancellationToken);

            if (paciente is null || paciente.Id != pacienteId)
            {
                throw new ForbiddenException("No tiene permiso para consultar los turnos de otro paciente.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar los turnos de un paciente.");
        }

        var turnos = await _turnoRepository.ObtenerPorPacienteAsync(pacienteId, cancellationToken);

        return turnos.Select(TurnoMapper.ToDto).ToList();
    }

    public async Task<IReadOnlyList<TurnoDto>> ObtenerPorMedicoAsync(
        int medicoId,
        DateTime? desde,
        DateTime? hasta,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsMedico)
        {
            var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(
                solicitante.UsuarioId,
                cancellationToken);

            if (medico is null || medico.Id != medicoId)
            {
                throw new ForbiddenException("No tiene permiso para consultar la agenda de otro médico.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar la agenda de un médico.");
        }

        if (desde.HasValue && hasta.HasValue && !ReglasHorarias.RangoValido(desde.Value, hasta.Value))
        {
            throw new ValidationException("La fecha desde debe ser anterior a la fecha hasta.");
        }

        var turnos = await _turnoRepository.ObtenerPorMedicoAsync(medicoId, desde, hasta, cancellationToken);

        return turnos.Select(TurnoMapper.ToDto).ToList();
    }

    public async Task<IReadOnlyList<TurnoDisponibleDto>> ObtenerDisponiblesAsync(
        int medicoId,
        int especialidadId,
        DateOnly fecha,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (medicoId <= 0)
        {
            throw new ValidationException("El médico indicado no es válido.");
        }

        if (especialidadId <= 0)
        {
            throw new ValidationException("La especialidad indicada no es válida.");
        }

        var medico = await _medicoRepository.ObtenerPorIdAsync(medicoId, cancellationToken)
            ?? throw new NotFoundException("No se encontró el médico indicado.");

        if (medico.Usuario is not null && medico.Usuario.Estado != EstadoUsuario.Activo)
        {
            throw new ValidationException("El médico indicado no está activo.");
        }

        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(especialidadId, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        if (!especialidad.Activa)
        {
            throw new ValidationException("La especialidad indicada no está activa.");
        }

        var dia = ReglasHorarias.ADiaSemana(fecha.DayOfWeek);
        var disponibilidades = await _disponibilidadRepository.ObtenerPorMedicoYDiaAsync(
            medicoId,
            dia,
            cancellationToken);

        var franjasActivas = disponibilidades
            .Where(disponibilidad => disponibilidad.Activa && disponibilidad.EspecialidadId == especialidadId)
            .ToList();

        if (franjasActivas.Count == 0)
        {
            return Array.Empty<TurnoDisponibleDto>();
        }

        var inicioDia = _reloj.AUtc(fecha, TimeOnly.MinValue);
        var inicioDiaSiguiente = _reloj.AUtc(fecha.AddDays(1), TimeOnly.MinValue);
        var turnosDelDia = await _turnoRepository.ObtenerPorMedicoYRangoAsync(
            medicoId,
            inicioDia,
            inicioDiaSiguiente,
            cancellationToken);

        var turnosOcupados = turnosDelDia
            .Where(turno => turno.Estado != EstadoTurno.Cancelado)
            .ToList();

        var ahora = _reloj.AhoraUtc();
        var disponibles = new List<TurnoDisponibleDto>();

        foreach (var franja in franjasActivas)
        {
            var cursor = franja.HoraInicio;

            while (true)
            {
                var fin = TimeOnly.FromTimeSpan(
                    cursor.ToTimeSpan().Add(TimeSpan.FromMinutes(especialidad.DuracionTurnoMinutos)));

                if (fin > franja.HoraFin)
                {
                    break;
                }

                var inicioTurno = _reloj.AUtc(fecha, cursor);
                var finTurno = _reloj.AUtc(fecha, fin);

                var ocupado = turnosOcupados.Any(turno =>
                    ReglasHorarias.SeSuperponen(
                        turno.FechaHoraInicio,
                        turno.FechaHoraFin,
                        inicioTurno,
                        finTurno));

                if (inicioTurno >= ahora && !ocupado)
                {
                    disponibles.Add(new TurnoDisponibleDto
                    {
                        MedicoId = medicoId,
                        EspecialidadId = especialidadId,
                        FechaHoraInicio = inicioTurno,
                        FechaHoraFin = finTurno
                    });
                }

                cursor = fin;
            }
        }

        return disponibles
            .OrderBy(disponible => disponible.FechaHoraInicio)
            .ToList();
    }

    public async Task<TurnoDto> CrearAsync(
        CrearTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (!solicitante.EsPaciente && !solicitante.EsAdministrador)
        {
            throw new ForbiddenException("Solo un paciente o un administrador puede reservar turnos.");
        }

        if (request.MedicoId <= 0)
        {
            throw new ValidationException("El médico indicado no es válido.");
        }

        if (request.EspecialidadId <= 0)
        {
            throw new ValidationException("La especialidad indicada no es válida.");
        }

        if (request.PacienteId.HasValue && request.PacienteId.Value <= 0)
        {
            throw new ValidationException("El paciente indicado no es válido.");
        }

        var motivoConsulta = string.IsNullOrWhiteSpace(request.MotivoConsulta)
            ? null
            : request.MotivoConsulta.Trim();

        if (motivoConsulta is not null && motivoConsulta.Length > LongitudMaximaMotivoConsulta)
        {
            throw new ValidationException(
                $"El motivo de consulta no puede superar los {LongitudMaximaMotivoConsulta} caracteres.");
        }

        var paciente = await ResolverPacienteParaReservaAsync(request, solicitante, cancellationToken);

        var medico = await _medicoRepository.ObtenerPorIdAsync(request.MedicoId, cancellationToken)
            ?? throw new NotFoundException("No se encontró el médico indicado.");

        if (medico.Usuario is not null && medico.Usuario.Estado != EstadoUsuario.Activo)
        {
            throw new ValidationException("El médico indicado no está activo.");
        }

        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(
            request.EspecialidadId,
            cancellationToken) ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        if (!especialidad.Activa)
        {
            throw new ValidationException("La especialidad indicada no está activa.");
        }

        var fechaHoraInicio = request.FechaHoraInicio;

        if (fechaHoraInicio < _reloj.AhoraUtc())
        {
            throw new ValidationException("No se puede reservar un turno en el pasado.");
        }

        var fechaHoraFin = fechaHoraInicio.AddMinutes(especialidad.DuracionTurnoMinutos);

        await ValidarFranjaAsync(medico.Id, especialidad, fechaHoraInicio, fechaHoraFin, null, cancellationToken);

        var turno = new Turno
        {
            MedicoId = medico.Id,
            Medico = medico,
            PacienteId = paciente.Id,
            Paciente = paciente,
            EspecialidadId = especialidad.Id,
            Especialidad = especialidad,
            FechaHoraInicio = fechaHoraInicio,
            FechaHoraFin = fechaHoraFin,
            Estado = EstadoTurno.Reservado,
            MotivoConsulta = motivoConsulta,
            FechaCreacion = _reloj.AhoraUtc(),
            FechaActualizacion = _reloj.AhoraUtc()
        };

        var creado = await _turnoRepository.AgregarAsync(turno, cancellationToken);

        return TurnoMapper.ToDto(creado);
    }

    public async Task<TurnoDto> CancelarAsync(
        int id,
        CancelarTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var motivoCancelacion = string.IsNullOrWhiteSpace(request.Motivo)
            ? null
            : request.Motivo.Trim();

        if (motivoCancelacion is not null && motivoCancelacion.Length > LongitudMaximaMotivoCancelacion)
        {
            throw new ValidationException(
                $"El motivo de cancelación no puede superar los {LongitudMaximaMotivoCancelacion} caracteres.");
        }

        var turno = await _turnoRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el turno indicado.");

        await ValidarAccesoAlTurnoAsync(turno, solicitante, cancellationToken);

        if (turno.Estado == EstadoTurno.Cancelado)
        {
            throw new ValidationException("El turno ya está cancelado.");
        }

        if (turno.Estado.EsTerminal())
        {
            throw new ValidationException("No se puede cancelar un turno que ya está finalizado.");
        }

        if (turno.FechaHoraInicio <= _reloj.AhoraUtc())
        {
            throw new ValidationException("No se puede cancelar un turno que ya comenzó.");
        }

        turno.Estado = EstadoTurno.Cancelado;
        turno.MotivoCancelacion = motivoCancelacion;
        turno.FechaActualizacion = _reloj.AhoraUtc();

        await _turnoRepository.ActualizarAsync(turno, cancellationToken);

        return TurnoMapper.ToDto(turno);
    }

    public async Task<TurnoDto> ReprogramarAsync(
        int id,
        ReprogramarTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var turno = await _turnoRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el turno indicado.");

        await ValidarAccesoAlTurnoAsync(turno, solicitante, cancellationToken);

        if (!turno.Estado.PuedeReprogramarse())
        {
            throw new ValidationException("El turno no se puede reprogramar en su estado actual.");
        }

        if (turno.FechaHoraInicio <= _reloj.AhoraUtc())
        {
            throw new ValidationException("No se puede reprogramar un turno que ya comenzó.");
        }

        if (request.NuevaFechaHoraInicio < _reloj.AhoraUtc())
        {
            throw new ValidationException("La nueva fecha del turno no puede ser pasada.");
        }

        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(
            turno.EspecialidadId,
            cancellationToken) ?? throw new NotFoundException("No se encontró la especialidad del turno.");

        var fechaHoraFin = request.NuevaFechaHoraInicio.AddMinutes(especialidad.DuracionTurnoMinutos);

        await ValidarFranjaAsync(
            turno.MedicoId,
            especialidad,
            request.NuevaFechaHoraInicio,
            fechaHoraFin,
            turno.Id,
            cancellationToken);

        turno.FechaHoraInicio = request.NuevaFechaHoraInicio;
        turno.FechaHoraFin = fechaHoraFin;
        turno.FechaActualizacion = _reloj.AhoraUtc();

        await _turnoRepository.ActualizarAsync(turno, cancellationToken);

        return TurnoMapper.ToDto(turno);
    }

    public async Task<TurnoDto> CambiarEstadoAsync(
        int id,
        ActualizarEstadoTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (!Enum.IsDefined(request.Estado))
        {
            throw new ValidationException("El estado indicado no es válido.");
        }

        if (request.Observaciones is not null
            && request.Observaciones.Trim().Length > LongitudMaximaObservaciones)
        {
            throw new ValidationException(
                $"Las observaciones no pueden superar los {LongitudMaximaObservaciones} caracteres.");
        }

        if (solicitante.EsPaciente)
        {
            throw new ForbiddenException("El paciente no puede cambiar el estado clínico de un turno.");
        }

        var turno = await _turnoRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el turno indicado.");

        await ValidarAccesoAlTurnoAsync(turno, solicitante, cancellationToken);

        if (request.Estado == EstadoTurno.Cancelado)
        {
            throw new ValidationException("Para anular un turno debe usar la cancelación.");
        }

        if (!turno.PuedeTransicionarA(request.Estado))
        {
            throw new ValidationException(
                $"No se puede pasar del estado {turno.Estado} al estado {request.Estado}.");
        }

        turno.Estado = request.Estado;

        if (request.Observaciones is not null)
        {
            turno.Observaciones = request.Observaciones.Trim();
        }

        turno.FechaActualizacion = _reloj.AhoraUtc();

        await _turnoRepository.ActualizarAsync(turno, cancellationToken);

        return TurnoMapper.ToDto(turno);
    }

    private async Task<Paciente> ResolverPacienteParaReservaAsync(
        CrearTurnoRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken)
    {
        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(
                solicitante.UsuarioId,
                cancellationToken) ?? throw new ForbiddenException("No se encontró el perfil de paciente del usuario.");

            if (request.PacienteId.HasValue && request.PacienteId.Value != paciente.Id)
            {
                throw new ForbiddenException("No puede reservar un turno para otro paciente.");
            }

            if (paciente.Usuario is not null && paciente.Usuario.Estado != EstadoUsuario.Activo)
            {
                throw new ForbiddenException("El paciente no está habilitado para reservar turnos.");
            }

            return paciente;
        }

        if (!request.PacienteId.HasValue)
        {
            throw new ValidationException("El paciente es obligatorio cuando reserva un administrador.");
        }

        var pacienteAdministrado = await _pacienteRepository.ObtenerPorIdAsync(
            request.PacienteId.Value,
            cancellationToken) ?? throw new NotFoundException("No se encontró el paciente indicado.");

        if (pacienteAdministrado.Usuario is not null
            && pacienteAdministrado.Usuario.Estado != EstadoUsuario.Activo)
        {
            throw new ValidationException("El paciente indicado no está activo.");
        }

        return pacienteAdministrado;
    }

    private async Task ValidarFranjaAsync(
        int medicoId,
        Especialidad especialidad,
        DateTime fechaHoraInicio,
        DateTime fechaHoraFin,
        int? excluirId,
        CancellationToken cancellationToken)
    {
        if (!ReglasHorarias.RangoValido(fechaHoraInicio, fechaHoraFin))
        {
            throw new ValidationException("La fecha de inicio debe ser anterior a la fecha de fin.");
        }

        var inicioLocal = _reloj.AHoraLocal(fechaHoraInicio);
        var finLocal = _reloj.AHoraLocal(fechaHoraFin);
        var dia = ReglasHorarias.ADiaSemana(inicioLocal.DayOfWeek);
        var disponibilidades = await _disponibilidadRepository.ObtenerPorMedicoYDiaAsync(
            medicoId,
            dia,
            cancellationToken);

        var horaInicio = TimeOnly.FromDateTime(inicioLocal);
        var horaFin = TimeOnly.FromDateTime(finLocal);

        var coincide = disponibilidades.Any(disponibilidad =>
            disponibilidad.Activa
            && disponibilidad.EspecialidadId == especialidad.Id
            && ReglasHorarias.FranjaContenida(horaInicio, horaFin, disponibilidad.HoraInicio, disponibilidad.HoraFin)
            && ReglasHorarias.EstaAlineada(
                horaInicio,
                disponibilidad.HoraInicio,
                especialidad.DuracionTurnoMinutos));

        if (!coincide)
        {
            throw new ValidationException(
                "El horario no corresponde a una franja de disponibilidad activa del médico para esa especialidad.");
        }

        if (await _turnoRepository.ExisteSuperposicionAsync(
                medicoId,
                fechaHoraInicio,
                fechaHoraFin,
                excluirId,
                cancellationToken))
        {
            throw new ConflictException("Ya existe un turno en el horario indicado.");
        }
    }

    private async Task ValidarAccesoAlTurnoAsync(
        Turno turno,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsAdministrador)
        {
            return;
        }

        if (solicitante.EsMedico)
        {
            var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(
                solicitante.UsuarioId,
                cancellationToken);

            if (medico is null || medico.Id != turno.MedicoId)
            {
                throw new ForbiddenException("No tiene permiso para acceder al turno indicado.");
            }

            return;
        }

        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(
                solicitante.UsuarioId,
                cancellationToken);

            if (paciente is null || paciente.Id != turno.PacienteId)
            {
                throw new ForbiddenException("No tiene permiso para acceder al turno indicado.");
            }

            return;
        }

        throw new ForbiddenException("No tiene permiso para acceder al turno indicado.");
    }
}

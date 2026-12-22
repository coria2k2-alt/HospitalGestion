using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Application.DTOs.HistoriaClinica;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Interfaces.Time;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Application.Services;

public class AtencionMedicaService : IAtencionMedicaService
{
    private readonly IAtencionMedicaRepository _atencionRepository;
    private readonly ITurnoRepository _turnoRepository;
    private readonly IMedicoRepository _medicoRepository;
    private readonly IPacienteRepository _pacienteRepository;
    private readonly IEntradaHistoriaClinicaRepository _historiaRepository;
    private readonly IRelojHospitalario _reloj;

    public AtencionMedicaService(
        IAtencionMedicaRepository atencionRepository,
        ITurnoRepository turnoRepository,
        IMedicoRepository medicoRepository,
        IPacienteRepository pacienteRepository,
        IEntradaHistoriaClinicaRepository historiaRepository,
        IRelojHospitalario reloj)
    {
        _atencionRepository = atencionRepository;
        _turnoRepository = turnoRepository;
        _medicoRepository = medicoRepository;
        _pacienteRepository = pacienteRepository;
        _historiaRepository = historiaRepository;
        _reloj = reloj;
    }

    public async Task<AtencionMedicaDto> ObtenerPorIdAsync(
        int id,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var atencion = await _atencionRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 la atenci\u00f3n m\u00e9dica indicada.");

        await ValidarAccesoAsync(atencion, solicitante, cancellationToken);

        return AtencionMedicaMapper.ToDto(atencion);
    }

    public async Task<AtencionMedicaDto> CrearAsync(
        CrearAtencionMedicaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (!solicitante.EsMedico && !solicitante.EsAdministrador)
        {
            throw new ForbiddenException("Solo un m\u00e9dico o un administrador puede crear una atenci\u00f3n m\u00e9dica.");
        }

        if (string.IsNullOrWhiteSpace(request.Diagnostico))
        {
            throw new ValidationException("El diagn\u00f3stico es obligatorio.");
        }

        var turno = await _turnoRepository.ObtenerPorIdAsync(request.TurnoId, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 el turno indicado.");

        if (turno.Estado is EstadoTurno.Cancelado or EstadoTurno.Ausente)
        {
            throw new ValidationException("No se puede registrar una atenci\u00f3n para un turno cancelado o ausente.");
        }

        if (solicitante.EsMedico)
        {
            var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (medico is null || medico.Id != turno.MedicoId)
            {
                throw new ForbiddenException("No puede crear una atenci\u00f3n para un turno de otro m\u00e9dico.");
            }
        }

        var existente = await _atencionRepository.ObtenerPorTurnoIdAsync(request.TurnoId, cancellationToken);
        if (existente is not null)
        {
            throw new ConflictException("Ya existe una atenci\u00f3n m\u00e9dica para este turno.");
        }

        var atencion = new AtencionMedica
        {
            TurnoId = turno.Id,
            MedicoId = turno.MedicoId,
            PacienteId = turno.PacienteId,
            Diagnostico = request.Diagnostico.Trim(),
            Tratamiento = string.IsNullOrWhiteSpace(request.Tratamiento)
                ? null
                : request.Tratamiento.Trim(),
            Estado = EstadoAtencion.EnCurso,
            FechaCreacion = _reloj.AhoraUtc()
        };

        var creado = await _atencionRepository.AgregarAsync(atencion, cancellationToken);

        return AtencionMedicaMapper.ToDto(creado);
    }

    public async Task<AtencionMedicaDto> CerrarAsync(
        int id,
        CerrarAtencionMedicaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (!solicitante.EsMedico && !solicitante.EsAdministrador)
        {
            throw new ForbiddenException("Solo un m\u00e9dico o un administrador puede cerrar una atenci\u00f3n.");
        }

        var atencion = await _atencionRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 la atenci\u00f3n m\u00e9dica indicada.");

        await ValidarAccesoAsync(atencion, solicitante, cancellationToken);

        if (!ReglasAtencion.PuedeReabrirse(atencion.Estado))
        {
            throw new ValidationException("La atenci\u00f3n ya est\u00e1 cerrada y no se puede reabrir.");
        }

        if (atencion.Estado == EstadoAtencion.Cancelada)
        {
            throw new ValidationException("No se puede cerrar una atenci\u00f3n cancelada.");
        }

        var turno = await _turnoRepository.ObtenerPorIdAsync(atencion.TurnoId, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 el turno asociado a la atenci\u00f3n.");

        if (!ReglasAtencion.PuedeCerrarse(turno.Estado))
        {
            throw new ValidationException("Solo se puede cerrar una atenci\u00f3n cuando el turno est\u00e1 en estado Atendido.");
        }

        atencion.Estado = EstadoAtencion.Cerrada;
        atencion.FechaCierre = _reloj.AhoraUtc();
        atencion.ObservacionesCierre = string.IsNullOrWhiteSpace(request.ObservacionesCierre)
            ? null
            : request.ObservacionesCierre.Trim();

        await _atencionRepository.ActualizarAsync(atencion, cancellationToken);

        return AtencionMedicaMapper.ToDto(atencion);
    }

    public async Task<IReadOnlyList<AtencionMedicaDto>> ObtenerPorPacienteAsync(
        int pacienteId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (paciente is null || paciente.Id != pacienteId)
            {
                throw new ForbiddenException("No tiene permiso para consultar las atenciones de otro paciente.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar atenciones de pacientes.");
        }

        var atenciones = await _atencionRepository.ObtenerPorPacienteAsync(pacienteId, cancellationToken);

        return atenciones.Select(AtencionMedicaMapper.ToDto).ToList();
    }

    public async Task<IReadOnlyList<AtencionMedicaDto>> ObtenerPorMedicoAsync(
        int medicoId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsMedico)
        {
            var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (medico is null || medico.Id != medicoId)
            {
                throw new ForbiddenException("No tiene permiso para consultar las atenciones de otro m\u00e9dico.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar atenciones de un m\u00e9dico.");
        }

        var atenciones = await _atencionRepository.ObtenerPorMedicoAsync(medicoId, cancellationToken);

        return atenciones.Select(AtencionMedicaMapper.ToDto).ToList();
    }

    public async Task<IReadOnlyList<EntradaHistoriaClinicaDto>> ObtenerHistoriaPorPacienteAsync(
        int pacienteId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (paciente is null || paciente.Id != pacienteId)
            {
                throw new ForbiddenException("No tiene permiso para consultar la historia de otro paciente.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar la historia cl\u00ednica.");
        }

        var entradas = await _historiaRepository.ObtenerPorPacienteAsync(pacienteId, cancellationToken);

        return EntradaHistoriaClinicaMapper.ToDtoList(entradas);
    }

    public async Task<BusquedaPacientesHistoriaClinicaDto> BuscarPacientesVinculadosAsync(
        string? busqueda,
        int pagina,
        int tamanoPagina,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var medico = await ObtenerMedicoSolicitanteAsync(solicitante, cancellationToken);
        ValidarPaginacion(pagina, tamanoPagina);
        var busquedaNormalizada = NormalizarBusqueda(busqueda);

        var (pacientes, total) = await _pacienteRepository.ObtenerVinculadosPorMedicoAsync(
            medico.Id,
            busquedaNormalizada,
            pagina,
            tamanoPagina,
            cancellationToken);

        return HistoriaClinicaMapper.ToBusquedaDto(pacientes, total, pagina, tamanoPagina);
    }

    public async Task<HistoriaClinicaPacienteDto> ObtenerHistoriaClinicaPacienteAsync(
        int pacienteId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (pacienteId <= 0)
        {
            throw new ValidationException("El paciente indicado no es v\u00e1lido.");
        }

        var medico = await ObtenerMedicoSolicitanteAsync(solicitante, cancellationToken);
        var paciente = await _pacienteRepository.ObtenerPorIdAsync(pacienteId, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 el paciente indicado.");

        var vinculado = await _pacienteRepository.EstaVinculadoConMedicoAsync(
            pacienteId,
            medico.Id,
            cancellationToken);
        if (!vinculado)
        {
            throw new ForbiddenException("No tiene permiso para consultar la historia cl\u00ednica de este paciente.");
        }

        var atenciones = await _atencionRepository.ObtenerPorPacienteAsync(pacienteId, cancellationToken);
        var entradas = await _historiaRepository.ObtenerPorPacienteAsync(pacienteId, cancellationToken);

        return HistoriaClinicaMapper.ToDto(paciente, atenciones, entradas);
    }

    public async Task<IReadOnlyList<EntradaHistoriaClinicaDto>> ObtenerHistoriaPorAtencionAsync(
        int atencionId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var atencion = await _atencionRepository.ObtenerPorIdAsync(atencionId, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 la atenci\u00f3n m\u00e9dica indicada.");

        await ValidarAccesoAsync(atencion, solicitante, cancellationToken);

        var entradas = await _historiaRepository.ObtenerPorAtencionAsync(atencionId, cancellationToken);

        return EntradaHistoriaClinicaMapper.ToDtoList(entradas);
    }

    public async Task<EntradaHistoriaClinicaDto> AgregarEntradaHistoriaAsync(
        CrearEntradaHistoriaClinicaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (!solicitante.EsMedico && !solicitante.EsAdministrador)
        {
            throw new ForbiddenException("Solo un m\u00e9dico o un administrador puede agregar una entrada a la historia cl\u00ednica.");
        }

        if (string.IsNullOrWhiteSpace(request.Contenido))
        {
            throw new ValidationException("El contenido de la entrada es obligatorio.");
        }

        var atencion = await _atencionRepository.ObtenerPorIdAsync(request.AtencionMedicaId, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 la atenci\u00f3n m\u00e9dica indicada.");

        await ValidarAccesoAsync(atencion, solicitante, cancellationToken);

        if (atencion.Estado == EstadoAtencion.Cancelada)
        {
            throw new ValidationException("No se puede agregar una entrada a una atenci\u00f3n cancelada.");
        }

        if (atencion.Estado == EstadoAtencion.Cerrada)
        {
            throw new ValidationException("No se puede agregar una entrada a una atenci\u00f3n cerrada.");
        }

        var entrada = new EntradaHistoriaClinica
        {
            AtencionMedicaId = atencion.Id,
            PacienteId = atencion.PacienteId,
            Contenido = request.Contenido.Trim(),
            FechaCreacion = _reloj.AhoraUtc(),
            UsuarioId = solicitante.UsuarioId
        };

        var creado = await _historiaRepository.AgregarAsync(entrada, cancellationToken);

        return EntradaHistoriaClinicaMapper.ToDto(creado);
    }

    private async Task ValidarAccesoAsync(
        AtencionMedica atencion,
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
            var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (medico is null || medico.Id != atencion.MedicoId)
            {
                throw new ForbiddenException("No tiene permiso para acceder a esta atenci\u00f3n.");
            }
            return;
        }

        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (paciente is null || paciente.Id != atencion.PacienteId)
            {
                throw new ForbiddenException("No tiene permiso para acceder a esta atenci\u00f3n.");
            }
            return;
        }

        throw new ForbiddenException("No tiene permiso para acceder a esta atenci\u00f3n.");
    }

    private async Task<Medico> ObtenerMedicoSolicitanteAsync(
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken)
    {
        if (!solicitante.EsMedico)
        {
            throw new ForbiddenException("Solo un m\u00e9dico puede consultar la historia cl\u00ednica de sus pacientes.");
        }

        var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
        if (medico is null)
        {
            throw new ForbiddenException("No se encontr\u00f3 un perfil de m\u00e9dico asociado a esta cuenta.");
        }

        return medico;
    }

    private static void ValidarPaginacion(int pagina, int tamanoPagina)
    {
        if (pagina < 1)
        {
            throw new ValidationException("La p\u00e1gina debe ser mayor o igual a 1.");
        }

        if (tamanoPagina < 1 || tamanoPagina > 50)
        {
            throw new ValidationException("El tama\u00f1o de p\u00e1gina debe estar entre 1 y 50.");
        }
    }

    private static string? NormalizarBusqueda(string? busqueda)
    {
        if (string.IsNullOrWhiteSpace(busqueda))
        {
            return null;
        }

        var normalizada = busqueda.Trim();
        if (normalizada.Length > 100)
        {
            throw new ValidationException("La b\u00fasqueda no puede superar los 100 caracteres.");
        }

        return normalizada;
    }
}

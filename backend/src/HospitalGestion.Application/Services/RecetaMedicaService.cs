using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Recetas;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Application.Services;

public class RecetaMedicaService : IRecetaMedicaService
{
    private readonly IRecetaMedicaRepository _recetaRepository;
    private readonly IAtencionMedicaRepository _atencionRepository;
    private readonly IMedicoRepository _medicoRepository;
    private readonly IPacienteRepository _pacienteRepository;

    public RecetaMedicaService(
        IRecetaMedicaRepository recetaRepository,
        IAtencionMedicaRepository atencionRepository,
        IMedicoRepository medicoRepository,
        IPacienteRepository pacienteRepository)
    {
        _recetaRepository = recetaRepository;
        _atencionRepository = atencionRepository;
        _medicoRepository = medicoRepository;
        _pacienteRepository = pacienteRepository;
    }

    public async Task<RecetaMedicaDto> ObtenerPorIdAsync(
        int id,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var receta = await _recetaRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 la receta m\u00e9dica indicada.");

        await ValidarAccesoAsync(receta, solicitante, cancellationToken);

        return RecetaMedicaMapper.ToDto(receta);
    }

    public async Task<RecetaMedicaDto> CrearAsync(
        CrearRecetaMedicaRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        if (!solicitante.EsMedico && !solicitante.EsAdministrador)
        {
            throw new ForbiddenException("Solo un m\u00e9dico o un administrador puede emitir una receta.");
        }

        if (!ReglasAtencion.RecetaTieneItemsValidos(request.Items))
        {
            throw new ValidationException("La receta debe contener al menos un medicamento.");
        }

        if (request.Items.Any(i => string.IsNullOrWhiteSpace(i.Medicamento)))
        {
            throw new ValidationException("Cada medicamento de la receta debe tener un nombre.");
        }

        var atencion = await _atencionRepository.ObtenerPorIdAsync(request.AtencionMedicaId, cancellationToken)
            ?? throw new NotFoundException("No se encontr\u00f3 la atenci\u00f3n m\u00e9dica indicada.");

        if (atencion.Estado == EstadoAtencion.Cancelada)
        {
            throw new ValidationException("No se puede emitir una receta para una atenci\u00f3n cancelada.");
        }

        if (solicitante.EsMedico)
        {
            var medico = await _medicoRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (medico is null || medico.Id != atencion.MedicoId)
            {
                throw new ForbiddenException("No puede emitir una receta para una atenci\u00f3n de otro m\u00e9dico.");
            }
        }

        var receta = new RecetaMedica
        {
            AtencionMedicaId = atencion.Id,
            MedicoId = atencion.MedicoId,
            PacienteId = atencion.PacienteId,
            FechaEmision = DateTime.UtcNow,
            IndicacionesGenerales = string.IsNullOrWhiteSpace(request.IndicacionesGenerales)
                ? null
                : request.IndicacionesGenerales.Trim(),
            Items = request.Items.Select(i => new ItemReceta
            {
                Medicamento = i.Medicamento.Trim(),
                Dosis = string.IsNullOrWhiteSpace(i.Dosis) ? null : i.Dosis.Trim(),
                Frecuencia = string.IsNullOrWhiteSpace(i.Frecuencia) ? null : i.Frecuencia.Trim(),
                Duracion = string.IsNullOrWhiteSpace(i.Duracion) ? null : i.Duracion.Trim(),
                Indicaciones = string.IsNullOrWhiteSpace(i.Indicaciones) ? null : i.Indicaciones.Trim()
            }).ToList()
        };

        var creado = await _recetaRepository.AgregarAsync(receta, cancellationToken);

        creado.Medico = atencion.Medico;
        creado.Paciente = atencion.Paciente;

        return RecetaMedicaMapper.ToDto(creado);
    }

    public async Task<IReadOnlyList<RecetaMedicaDto>> ObtenerPorPacienteAsync(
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
                throw new ForbiddenException("No tiene permiso para consultar las recetas de otro paciente.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar recetas de pacientes.");
        }

        var recetas = await _recetaRepository.ObtenerPorPacienteAsync(pacienteId, cancellationToken);

        return recetas.Select(RecetaMedicaMapper.ToDto).ToList();
    }

    public async Task<IReadOnlyList<RecetaMedicaDto>> ObtenerPorMedicoAsync(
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
                throw new ForbiddenException("No tiene permiso para consultar las recetas de otro m\u00e9dico.");
            }
        }
        else if (!solicitante.EsAdministrador)
        {
            throw new ForbiddenException("No tiene permiso para consultar recetas de un m\u00e9dico.");
        }

        var recetas = await _recetaRepository.ObtenerPorMedicoAsync(medicoId, cancellationToken);

        return recetas.Select(RecetaMedicaMapper.ToDto).ToList();
    }

    private async Task ValidarAccesoAsync(
        RecetaMedica receta,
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
            if (medico is null || medico.Id != receta.MedicoId)
            {
                throw new ForbiddenException("No tiene permiso para acceder a esta receta.");
            }
            return;
        }

        if (solicitante.EsPaciente)
        {
            var paciente = await _pacienteRepository.ObtenerPorUsuarioIdAsync(solicitante.UsuarioId, cancellationToken);
            if (paciente is null || paciente.Id != receta.PacienteId)
            {
                throw new ForbiddenException("No tiene permiso para acceder a esta receta.");
            }
            return;
        }

        throw new ForbiddenException("No tiene permiso para acceder a esta receta.");
    }
}

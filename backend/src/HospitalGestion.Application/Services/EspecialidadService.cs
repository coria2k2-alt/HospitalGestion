using HospitalGestion.Application.DTOs.Especialidades;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Services;

public class EspecialidadService : IEspecialidadService
{
    private const int DuracionMinimaMinutos = 5;
    private const int DuracionMaximaMinutos = 240;

    private readonly IEspecialidadRepository _especialidadRepository;

    public EspecialidadService(IEspecialidadRepository especialidadRepository)
    {
        _especialidadRepository = especialidadRepository;
    }

    public async Task<IReadOnlyList<EspecialidadDto>> ObtenerTodasAsync(
        bool? soloActivas = null,
        CancellationToken cancellationToken = default)
    {
        var especialidades = await _especialidadRepository.ObtenerTodasAsync(soloActivas, cancellationToken);

        return especialidades.Select(EspecialidadMapper.ToDto).ToList();
    }

    public async Task<EspecialidadDto> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        return EspecialidadMapper.ToDto(especialidad);
    }

    public async Task<EspecialidadDto> CrearAsync(
        CrearEspecialidadRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var nombre = ValidarNombre(request.Nombre);
        ValidarDuracion(request.DuracionTurnoMinutos);

        if (await _especialidadRepository.ExisteNombreAsync(nombre, cancellationToken: cancellationToken))
        {
            throw new ConflictException("Ya existe una especialidad con el nombre indicado.");
        }

        var especialidad = new Especialidad
        {
            Nombre = nombre,
            Descripcion = request.Descripcion?.Trim() ?? string.Empty,
            DuracionTurnoMinutos = request.DuracionTurnoMinutos,
            Activa = request.Activa
        };

        var creada = await _especialidadRepository.AgregarAsync(especialidad, cancellationToken);

        return EspecialidadMapper.ToDto(creada);
    }

    public async Task<EspecialidadDto> ActualizarAsync(
        int id,
        ActualizarEspecialidadRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        var nombre = ValidarNombre(request.Nombre);
        ValidarDuracion(request.DuracionTurnoMinutos);

        if (await _especialidadRepository.ExisteNombreAsync(nombre, id, cancellationToken))
        {
            throw new ConflictException("Ya existe una especialidad con el nombre indicado.");
        }

        especialidad.Nombre = nombre;
        especialidad.Descripcion = request.Descripcion?.Trim() ?? string.Empty;
        especialidad.DuracionTurnoMinutos = request.DuracionTurnoMinutos;
        especialidad.Activa = request.Activa;

        await _especialidadRepository.ActualizarAsync(especialidad, cancellationToken);

        return EspecialidadMapper.ToDto(especialidad);
    }

    public async Task CambiarEstadoAsync(int id, bool activa, CancellationToken cancellationToken = default)
    {
        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        especialidad.Activa = activa;

        await _especialidadRepository.ActualizarAsync(especialidad, cancellationToken);
    }

    private static string ValidarNombre(string nombre)
    {
        if (string.IsNullOrWhiteSpace(nombre))
        {
            throw new ValidationException("El nombre de la especialidad es obligatorio.");
        }

        return nombre.Trim();
    }

    private static void ValidarDuracion(int duracionTurnoMinutos)
    {
        if (duracionTurnoMinutos < DuracionMinimaMinutos || duracionTurnoMinutos > DuracionMaximaMinutos)
        {
            throw new ValidationException(
                $"La duración del turno debe estar entre {DuracionMinimaMinutos} y {DuracionMaximaMinutos} minutos.");
        }
    }
}

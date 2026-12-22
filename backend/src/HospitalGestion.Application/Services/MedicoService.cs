using HospitalGestion.Application.DTOs.Medicos;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Mappings;

namespace HospitalGestion.Application.Services;

public class MedicoService : IMedicoService
{
    private readonly IMedicoRepository _medicoRepository;
    private readonly IEspecialidadRepository _especialidadRepository;
    private readonly IDisponibilidadHorariaRepository _disponibilidadRepository;

    public MedicoService(
        IMedicoRepository medicoRepository,
        IEspecialidadRepository especialidadRepository,
        IDisponibilidadHorariaRepository disponibilidadRepository)
    {
        _medicoRepository = medicoRepository;
        _especialidadRepository = especialidadRepository;
        _disponibilidadRepository = disponibilidadRepository;
    }

    public async Task<IReadOnlyList<MedicoResumenDto>> ObtenerActivosPorEspecialidadAsync(
        int especialidadId,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        if (especialidadId <= 0)
        {
            throw new ValidationException("La especialidad indicada no es válida.");
        }

        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(especialidadId, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        if (!especialidad.Activa)
        {
            throw new ValidationException("La especialidad indicada no está activa.");
        }

        var medicos = await _medicoRepository.ObtenerActivosPorEspecialidadAsync(
            especialidadId,
            cancellationToken);

        return medicos.Select(MedicoMapper.ToResumenDto).ToList();
    }

    public async Task<IReadOnlyList<MedicoGestionDto>> ObtenerParaGestionAsync(
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var medicos = await _medicoRepository.ObtenerTodosParaGestionAsync(cancellationToken);
        var disponibilidades = await _disponibilidadRepository.ObtenerTodasActivasAsync(cancellationToken);
        var especialidades = await _especialidadRepository.ObtenerTodasAsync(
            soloActivas: true,
            cancellationToken);

        var nombresPorEspecialidad = especialidades.ToDictionary(
            especialidad => especialidad.Id,
            especialidad => especialidad.Nombre);

        var especialidadesPorMedico = disponibilidades
            .Where(disponibilidad => nombresPorEspecialidad.ContainsKey(disponibilidad.EspecialidadId))
            .GroupBy(disponibilidad => disponibilidad.MedicoId)
            .ToDictionary(
                grupo => grupo.Key,
                grupo => (IReadOnlyList<string>)grupo
                    .Select(disponibilidad => nombresPorEspecialidad[disponibilidad.EspecialidadId])
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .OrderBy(nombre => nombre, StringComparer.OrdinalIgnoreCase)
                    .ToList());

        return medicos
            .Select(medico => MedicoMapper.ToGestionDto(
                medico,
                especialidadesPorMedico.GetValueOrDefault(medico.Id) ?? Array.Empty<string>()))
            .ToList();
    }
}

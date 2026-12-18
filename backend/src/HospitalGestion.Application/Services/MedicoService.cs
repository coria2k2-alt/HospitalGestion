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

    public MedicoService(
        IMedicoRepository medicoRepository,
        IEspecialidadRepository especialidadRepository)
    {
        _medicoRepository = medicoRepository;
        _especialidadRepository = especialidadRepository;
    }

    public async Task<IReadOnlyList<MedicoResumenDto>> ObtenerActivosPorEspecialidadAsync(
        int especialidadId,
        CancellationToken cancellationToken = default)
    {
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
}

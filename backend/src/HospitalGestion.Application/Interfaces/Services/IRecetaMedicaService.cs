using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Recetas;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IRecetaMedicaService
{
    Task<RecetaMedicaDto> ObtenerPorIdAsync(int id, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<RecetaMedicaDto> CrearAsync(CrearRecetaMedicaRequestDto request, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RecetaMedicaDto>> ObtenerPorPacienteAsync(int pacienteId, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RecetaMedicaDto>> ObtenerPorMedicoAsync(int medicoId, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
}

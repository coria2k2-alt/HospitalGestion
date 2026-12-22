using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Application.DTOs.HistoriaClinica;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IAtencionMedicaService
{
    Task<AtencionMedicaDto> ObtenerPorIdAsync(int id, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<AtencionMedicaDto> CrearAsync(CrearAtencionMedicaRequestDto request, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<AtencionMedicaDto> CerrarAsync(int id, CerrarAtencionMedicaRequestDto request, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AtencionMedicaDto>> ObtenerPorPacienteAsync(int pacienteId, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<AtencionMedicaDto>> ObtenerPorMedicoAsync(int medicoId, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<EntradaHistoriaClinicaDto>> ObtenerHistoriaPorPacienteAsync(int pacienteId, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<EntradaHistoriaClinicaDto>> ObtenerHistoriaPorAtencionAsync(int atencionId, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
    Task<BusquedaPacientesHistoriaClinicaDto> BuscarPacientesVinculadosAsync(
        string? busqueda,
        int pagina,
        int tamanoPagina,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);
    Task<HistoriaClinicaPacienteDto> ObtenerHistoriaClinicaPacienteAsync(
        int pacienteId,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);
    Task<EntradaHistoriaClinicaDto> AgregarEntradaHistoriaAsync(CrearEntradaHistoriaClinicaRequestDto request, SolicitanteContexto solicitante, CancellationToken cancellationToken = default);
}

using HospitalGestion.API.Authorization;
using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Application.DTOs.HistoriaClinica;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/historia-clinica")]
[Authorize]
public sealed class HistoriaClinicaController : ControllerBase
{
    private readonly IAtencionMedicaService _atencionService;

    public HistoriaClinicaController(IAtencionMedicaService atencionService)
    {
        _atencionService = atencionService;
    }

    [HttpGet("paciente/{pacienteId:int}")]
    public async Task<ActionResult<IReadOnlyList<EntradaHistoriaClinicaDto>>> ObtenerPorPaciente(
        int pacienteId,
        CancellationToken cancellationToken)
    {
        var historia = await _atencionService.ObtenerHistoriaPorPacienteAsync(
            pacienteId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(historia);
    }

    [HttpGet("medico/pacientes")]
    [Authorize(Policy = PoliticasAutorizacion.Medico)]
    public async Task<ActionResult<BusquedaPacientesHistoriaClinicaDto>> BuscarPacientesVinculados(
        [FromQuery] string? busqueda,
        [FromQuery] int? pagina,
        [FromQuery] int? tamanoPagina,
        CancellationToken cancellationToken)
    {
        var resultado = await _atencionService.BuscarPacientesVinculadosAsync(
            busqueda,
            pagina ?? 1,
            tamanoPagina ?? 10,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(resultado);
    }

    [HttpGet("medico/pacientes/{pacienteId:int}")]
    [Authorize(Policy = PoliticasAutorizacion.Medico)]
    public async Task<ActionResult<HistoriaClinicaPacienteDto>> ObtenerHistoriaClinicaPaciente(
        int pacienteId,
        CancellationToken cancellationToken)
    {
        var historia = await _atencionService.ObtenerHistoriaClinicaPacienteAsync(
            pacienteId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(historia);
    }
}

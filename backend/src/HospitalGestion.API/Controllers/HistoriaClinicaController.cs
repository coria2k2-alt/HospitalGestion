using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Atenciones;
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
}

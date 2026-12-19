using HospitalGestion.API.Authorization;
using HospitalGestion.Application.DTOs.Medicos;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/medicos")]
[Authorize]
public sealed class MedicosController : ControllerBase
{
    private readonly IMedicoService _medicoService;

    public MedicosController(IMedicoService medicoService)
    {
        _medicoService = medicoService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<MedicoResumenDto>>> ObtenerActivosPorEspecialidad(
        [FromQuery] int especialidadId,
        CancellationToken cancellationToken)
    {
        var medicos = await _medicoService.ObtenerActivosPorEspecialidadAsync(
            especialidadId,
            cancellationToken);

        return Ok(medicos);
    }

    [HttpGet("gestion")]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<IReadOnlyList<MedicoGestionDto>>> ObtenerParaGestion(
        CancellationToken cancellationToken)
    {
        var medicos = await _medicoService.ObtenerParaGestionAsync(cancellationToken);

        return Ok(medicos);
    }
}

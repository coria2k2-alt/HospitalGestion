using HospitalGestion.API.Authorization;
using HospitalGestion.Application.DTOs.Especialidades;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/especialidades")]
[Authorize]
public sealed class EspecialidadesController : ControllerBase
{
    private readonly IEspecialidadService _especialidadService;

    public EspecialidadesController(IEspecialidadService especialidadService)
    {
        _especialidadService = especialidadService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<EspecialidadDto>>> ObtenerTodas(
        [FromQuery] bool? soloActivas,
        CancellationToken cancellationToken)
    {
        var especialidades = await _especialidadService.ObtenerTodasAsync(soloActivas, cancellationToken);
        return Ok(especialidades);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<EspecialidadDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var especialidad = await _especialidadService.ObtenerPorIdAsync(id, cancellationToken);
        return Ok(especialidad);
    }

    [HttpPost]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<EspecialidadDto>> Crear(
        [FromBody] CrearEspecialidadRequestDto request,
        CancellationToken cancellationToken)
    {
        var creada = await _especialidadService.CrearAsync(request, cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id = creada.Id }, creada);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<EspecialidadDto>> Actualizar(
        int id,
        [FromBody] ActualizarEspecialidadRequestDto request,
        CancellationToken cancellationToken)
    {
        var actualizada = await _especialidadService.ActualizarAsync(id, request, cancellationToken);
        return Ok(actualizada);
    }

    [HttpPatch("{id:int}/estado")]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<IActionResult> CambiarEstado(
        int id,
        [FromBody] CambiarEstadoEspecialidadRequestDto request,
        CancellationToken cancellationToken)
    {
        await _especialidadService.CambiarEstadoAsync(id, request.Activa, cancellationToken);
        return NoContent();
    }
}

using HospitalGestion.API.Authorization;
using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Disponibilidades;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/disponibilidades")]
[Authorize]
public sealed class DisponibilidadesController : ControllerBase
{
    private readonly IDisponibilidadHorariaService _disponibilidadService;

    public DisponibilidadesController(IDisponibilidadHorariaService disponibilidadService)
    {
        _disponibilidadService = disponibilidadService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<DisponibilidadHorariaDto>>> ObtenerPorMedico(
        [FromQuery] int medicoId,
        [FromQuery] bool? soloActivas,
        CancellationToken cancellationToken)
    {
        var disponibilidades = await _disponibilidadService.ObtenerPorMedicoAsync(
            medicoId,
            soloActivas,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(disponibilidades);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DisponibilidadHorariaDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var disponibilidad = await _disponibilidadService.ObtenerPorIdAsync(
            id,
            User.ObtenerSolicitante(),
            cancellationToken);
        return Ok(disponibilidad);
    }

    [HttpPost]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<DisponibilidadHorariaDto>> Crear(
        [FromBody] CrearDisponibilidadHorariaRequestDto request,
        CancellationToken cancellationToken)
    {
        var creada = await _disponibilidadService.CrearAsync(
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id = creada.Id }, creada);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<DisponibilidadHorariaDto>> Actualizar(
        int id,
        [FromBody] ActualizarDisponibilidadHorariaRequestDto request,
        CancellationToken cancellationToken)
    {
        var actualizada = await _disponibilidadService.ActualizarAsync(
            id,
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(actualizada);
    }

    [HttpPatch("{id:int}/estado")]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<IActionResult> CambiarEstado(
        int id,
        [FromBody] CambiarEstadoDisponibilidadHorariaRequestDto request,
        CancellationToken cancellationToken)
    {
        await _disponibilidadService.CambiarEstadoAsync(
            id,
            request.Activa,
            User.ObtenerSolicitante(),
            cancellationToken);

        return NoContent();
    }
}

using HospitalGestion.API.Authorization;
using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Recetas;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/recetas")]
[Authorize]
public sealed class RecetasController : ControllerBase
{
    private readonly IRecetaMedicaService _recetaService;

    public RecetasController(IRecetaMedicaService recetaService)
    {
        _recetaService = recetaService;
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<RecetaMedicaDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var receta = await _recetaService.ObtenerPorIdAsync(
            id,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(receta);
    }

    [HttpPost]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<RecetaMedicaDto>> Crear(
        [FromBody] CrearRecetaMedicaRequestDto request,
        CancellationToken cancellationToken)
    {
        var creada = await _recetaService.CrearAsync(
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id = creada.Id }, creada);
    }

    [HttpGet("paciente/{pacienteId:int}")]
    public async Task<ActionResult<IReadOnlyList<RecetaMedicaDto>>> ObtenerPorPaciente(
        int pacienteId,
        CancellationToken cancellationToken)
    {
        var recetas = await _recetaService.ObtenerPorPacienteAsync(
            pacienteId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(recetas);
    }

    [HttpGet("medico/{medicoId:int}")]
    public async Task<ActionResult<IReadOnlyList<RecetaMedicaDto>>> ObtenerPorMedico(
        int medicoId,
        CancellationToken cancellationToken)
    {
        var recetas = await _recetaService.ObtenerPorMedicoAsync(
            medicoId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(recetas);
    }
}

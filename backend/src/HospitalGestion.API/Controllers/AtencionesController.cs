using HospitalGestion.API.Authorization;
using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/atenciones")]
[Authorize]
public sealed class AtencionesController : ControllerBase
{
    private readonly IAtencionMedicaService _atencionService;

    public AtencionesController(IAtencionMedicaService atencionService)
    {
        _atencionService = atencionService;
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AtencionMedicaDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var atencion = await _atencionService.ObtenerPorIdAsync(
            id,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(atencion);
    }

    [HttpPost]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<AtencionMedicaDto>> Crear(
        [FromBody] CrearAtencionMedicaRequestDto request,
        CancellationToken cancellationToken)
    {
        var creada = await _atencionService.CrearAsync(
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id = creada.Id }, creada);
    }

    [HttpPatch("{id:int}/cerrar")]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<AtencionMedicaDto>> Cerrar(
        int id,
        [FromBody] CerrarAtencionMedicaRequestDto request,
        CancellationToken cancellationToken)
    {
        var atencion = await _atencionService.CerrarAsync(
            id,
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(atencion);
    }

    [HttpGet("paciente/{pacienteId:int}")]
    public async Task<ActionResult<IReadOnlyList<AtencionMedicaDto>>> ObtenerPorPaciente(
        int pacienteId,
        CancellationToken cancellationToken)
    {
        var atenciones = await _atencionService.ObtenerPorPacienteAsync(
            pacienteId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(atenciones);
    }

    [HttpGet("medico/{medicoId:int}")]
    public async Task<ActionResult<IReadOnlyList<AtencionMedicaDto>>> ObtenerPorMedico(
        int medicoId,
        CancellationToken cancellationToken)
    {
        var atenciones = await _atencionService.ObtenerPorMedicoAsync(
            medicoId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(atenciones);
    }

    [HttpGet("{id:int}/historia")]
    public async Task<ActionResult<IReadOnlyList<EntradaHistoriaClinicaDto>>> ObtenerHistoriaPorAtencion(
        int id,
        CancellationToken cancellationToken)
    {
        var historia = await _atencionService.ObtenerHistoriaPorAtencionAsync(
            id,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(historia);
    }

    [HttpPost("{id:int}/historia")]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<EntradaHistoriaClinicaDto>> AgregarEntradaHistoria(
        int id,
        [FromBody] CrearEntradaHistoriaClinicaRequestDto request,
        CancellationToken cancellationToken)
    {
        if (request.AtencionMedicaId != 0 && request.AtencionMedicaId != id)
        {
            return BadRequest(new ProblemDetails
            {
                Title = "Solicitud inválida.",
                Detail = "El identificador de atención del cuerpo no coincide con la ruta.",
                Status = StatusCodes.Status400BadRequest
            });
        }

        request.AtencionMedicaId = id;

        var entrada = await _atencionService.AgregarEntradaHistoriaAsync(
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id }, entrada);
    }
}

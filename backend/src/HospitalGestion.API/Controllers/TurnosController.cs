using HospitalGestion.API.Authorization;
using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Turnos;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/turnos")]
[Authorize]
public sealed class TurnosController : ControllerBase
{
    private readonly ITurnoService _turnoService;

    public TurnosController(ITurnoService turnoService)
    {
        _turnoService = turnoService;
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<TurnoDto>> ObtenerPorId(
        int id,
        CancellationToken cancellationToken)
    {
        var turno = await _turnoService.ObtenerPorIdAsync(
            id,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(turno);
    }

    [HttpGet("paciente/{pacienteId:int}")]
    public async Task<ActionResult<IReadOnlyList<TurnoDto>>> ObtenerPorPaciente(
        int pacienteId,
        CancellationToken cancellationToken)
    {
        var turnos = await _turnoService.ObtenerPorPacienteAsync(
            pacienteId,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(turnos);
    }

    [HttpGet("medico/{medicoId:int}")]
    public async Task<ActionResult<IReadOnlyList<TurnoDto>>> ObtenerPorMedico(
        int medicoId,
        [FromQuery] DateTime? desde,
        [FromQuery] DateTime? hasta,
        CancellationToken cancellationToken)
    {
        var turnos = await _turnoService.ObtenerPorMedicoAsync(
            medicoId,
            desde,
            hasta,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(turnos);
    }

    [HttpGet("disponibles")]
    public async Task<ActionResult<IReadOnlyList<TurnoDisponibleDto>>> ObtenerDisponibles(
        [FromQuery] int medicoId,
        [FromQuery] int especialidadId,
        [FromQuery] DateOnly fecha,
        CancellationToken cancellationToken)
    {
        var disponibles = await _turnoService.ObtenerDisponiblesAsync(
            medicoId,
            especialidadId,
            fecha,
            cancellationToken);

        return Ok(disponibles);
    }

    [HttpPost]
    [Authorize(Policy = PoliticasAutorizacion.ReservaTurno)]
    public async Task<ActionResult<TurnoDto>> Crear(
        [FromBody] CrearTurnoRequestDto request,
        CancellationToken cancellationToken)
    {
        var creado = await _turnoService.CrearAsync(
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id = creado.Id }, creado);
    }

    [HttpPatch("{id:int}/cancelar")]
    public async Task<ActionResult<TurnoDto>> Cancelar(
        int id,
        [FromBody] CancelarTurnoRequestDto request,
        CancellationToken cancellationToken)
    {
        var turno = await _turnoService.CancelarAsync(
            id,
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(turno);
    }

    [HttpPatch("{id:int}/reprogramar")]
    public async Task<ActionResult<TurnoDto>> Reprogramar(
        int id,
        [FromBody] ReprogramarTurnoRequestDto request,
        CancellationToken cancellationToken)
    {
        var turno = await _turnoService.ReprogramarAsync(
            id,
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(turno);
    }

    [HttpPatch("{id:int}/estado")]
    [Authorize(Policy = PoliticasAutorizacion.GestionAgenda)]
    public async Task<ActionResult<TurnoDto>> CambiarEstado(
        int id,
        [FromBody] ActualizarEstadoTurnoRequestDto request,
        CancellationToken cancellationToken)
    {
        var turno = await _turnoService.CambiarEstadoAsync(
            id,
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(turno);
    }
}

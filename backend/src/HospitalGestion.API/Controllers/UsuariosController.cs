using HospitalGestion.API.Authorization;
using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/usuarios")]
[Authorize]
public sealed class UsuariosController : ControllerBase
{
    private readonly IUsuarioService _usuarioService;

    public UsuariosController(IUsuarioService usuarioService)
    {
        _usuarioService = usuarioService;
    }

    [HttpGet]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<IReadOnlyList<UsuarioDto>>> ObtenerTodos(
        [FromQuery] string? rol,
        [FromQuery] EstadoUsuario? estado,
        [FromQuery] string? busqueda,
        CancellationToken cancellationToken)
    {
        var usuarios = await _usuarioService.ObtenerTodosAsync(
            rol,
            estado,
            busqueda,
            cancellationToken);

        return Ok(usuarios);
    }

    [HttpGet("{id:int}")]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<UsuarioDto>> ObtenerPorId(int id, CancellationToken cancellationToken)
    {
        var usuario = await _usuarioService.ObtenerPorIdAsync(id, cancellationToken);
        return Ok(usuario);
    }

    [HttpPost]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<UsuarioDto>> Crear(
        [FromBody] CrearUsuarioRequestDto request,
        CancellationToken cancellationToken)
    {
        var creado = await _usuarioService.CrearAsync(request, cancellationToken);

        return CreatedAtAction(nameof(ObtenerPorId), new { id = creado.Id }, creado);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<ActionResult<UsuarioDto>> Actualizar(
        int id,
        [FromBody] ActualizarUsuarioRequestDto request,
        CancellationToken cancellationToken)
    {
        var actualizado = await _usuarioService.ActualizarAsync(id, request, cancellationToken);
        return Ok(actualizado);
    }

    [HttpPatch("{id:int}/estado")]
    [Authorize(Policy = PoliticasAutorizacion.Administrador)]
    public async Task<IActionResult> CambiarEstado(
        int id,
        [FromBody] CambiarEstadoUsuarioRequestDto request,
        CancellationToken cancellationToken)
    {
        await _usuarioService.CambiarEstadoAsync(id, request.Estado, cancellationToken);
        return NoContent();
    }

    [HttpGet("me")]
    public async Task<ActionResult<PerfilUsuarioDto>> ObtenerPerfil(CancellationToken cancellationToken)
    {
        var perfil = await _usuarioService.ObtenerPerfilAsync(User.ObtenerUsuarioId(), cancellationToken);
        return Ok(perfil);
    }

    [HttpPut("me")]
    public async Task<ActionResult<PerfilUsuarioDto>> ActualizarPerfil(
        [FromBody] ActualizarPerfilRequestDto request,
        CancellationToken cancellationToken)
    {
        var perfil = await _usuarioService.ActualizarPerfilAsync(
            User.ObtenerUsuarioId(),
            request,
            cancellationToken);

        return Ok(perfil);
    }
}

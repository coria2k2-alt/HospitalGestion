using HospitalGestion.Application.DTOs.Auth;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/auth")]
[AllowAnonymous]
public sealed class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponseDto>> Login(
        [FromBody] LoginRequestDto request,
        CancellationToken cancellationToken)
    {
        var respuesta = await _authService.LoginAsync(request, cancellationToken);
        return Ok(respuesta);
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponseDto>> Register(
        [FromBody] RegistroPacienteRequestDto request,
        CancellationToken cancellationToken)
    {
        var respuesta = await _authService.RegistroPacienteAsync(request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, respuesta);
    }
}

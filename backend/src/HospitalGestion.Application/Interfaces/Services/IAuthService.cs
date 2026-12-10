using HospitalGestion.Application.DTOs.Auth;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IAuthService
{
    Task<AuthResponseDto> RegistroPacienteAsync(RegistroPacienteRequestDto request, CancellationToken cancellationToken = default);
    Task<AuthResponseDto> LoginAsync(LoginRequestDto request, CancellationToken cancellationToken = default);
}

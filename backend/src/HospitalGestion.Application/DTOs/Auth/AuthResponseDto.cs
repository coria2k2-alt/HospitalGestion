using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Auth;

public class AuthResponseDto
{
    public string Token { get; set; } = string.Empty;
    public int UsuarioId { get; set; }
    public string Email { get; set; } = string.Empty;
    public string NombreCompleto { get; set; } = string.Empty;
    public TipoRol Rol { get; set; }
}

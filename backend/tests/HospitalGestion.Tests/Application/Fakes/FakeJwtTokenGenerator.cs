using HospitalGestion.Application.Interfaces.Security;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Tests.Application.Fakes;

public class FakeJwtTokenGenerator : IJwtTokenGenerator
{
    public List<(int UsuarioId, string Email, TipoRol Rol)> Llamadas { get; } = new();

    public string GenerarToken(int usuarioId, string email, TipoRol rol)
    {
        Llamadas.Add((usuarioId, email, rol));
        return $"token-{usuarioId}-{email}-{rol}";
    }
}

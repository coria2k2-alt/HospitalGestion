using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Interfaces.Security;

public interface IJwtTokenGenerator
{
    string GenerarToken(int usuarioId, string email, TipoRol rol);
}

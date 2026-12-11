using System.Security.Claims;
using HospitalGestion.Application.Exceptions;

namespace HospitalGestion.API.Extensions;

public static class ClaimsPrincipalExtensions
{
    public static int ObtenerUsuarioId(this ClaimsPrincipal principal)
    {
        var valor = principal.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(valor, out var usuarioId))
        {
            throw new UnauthorizedException("No se pudo identificar al usuario autenticado.");
        }

        return usuarioId;
    }
}

using HospitalGestion.Application.Exceptions;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Common;

public static class RolesSistema
{
    public const string Administrador = "Administrador";
    public const string Medico = "Medico";
    public const string Paciente = "Paciente";

    public static TipoRol ATipoRol(string nombreRol) => nombreRol switch
    {
        Administrador => TipoRol.Administrador,
        Medico => TipoRol.Medico,
        Paciente => TipoRol.Paciente,
        _ => throw new ValidationException($"Rol '{nombreRol}' no reconocido.")
    };
}

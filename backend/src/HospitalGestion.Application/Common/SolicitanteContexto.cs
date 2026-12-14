namespace HospitalGestion.Application.Common;

public sealed record SolicitanteContexto(int UsuarioId, string RolNombre)
{
    public bool EsAdministrador
        => string.Equals(RolNombre, RolesSistema.Administrador, StringComparison.OrdinalIgnoreCase);

    public bool EsMedico
        => string.Equals(RolNombre, RolesSistema.Medico, StringComparison.OrdinalIgnoreCase);

    public bool EsPaciente
        => string.Equals(RolNombre, RolesSistema.Paciente, StringComparison.OrdinalIgnoreCase);
}

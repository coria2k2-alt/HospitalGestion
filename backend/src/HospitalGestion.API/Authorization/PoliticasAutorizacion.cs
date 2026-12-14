using HospitalGestion.Application.Common;
using Microsoft.AspNetCore.Authorization;

namespace HospitalGestion.API.Authorization;

public static class PoliticasAutorizacion
{
    public const string Administrador = RolesSistema.Administrador;
    public const string Medico = RolesSistema.Medico;
    public const string Paciente = RolesSistema.Paciente;
    public const string GestionAgenda = "GestionAgenda";
    public const string ReservaTurno = "ReservaTurno";

    public static void Registrar(AuthorizationOptions options)
    {
        options.AddPolicy(Administrador, policy => policy.RequireRole(RolesSistema.Administrador));
        options.AddPolicy(Medico, policy => policy.RequireRole(RolesSistema.Medico));
        options.AddPolicy(Paciente, policy => policy.RequireRole(RolesSistema.Paciente));
        options.AddPolicy(
            GestionAgenda,
            policy => policy.RequireRole(RolesSistema.Administrador, RolesSistema.Medico));
        options.AddPolicy(
            ReservaTurno,
            policy => policy.RequireRole(RolesSistema.Paciente, RolesSistema.Administrador));
    }
}

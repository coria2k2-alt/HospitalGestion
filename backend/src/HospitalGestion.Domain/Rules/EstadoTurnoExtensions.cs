using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Domain.Rules;

public static class EstadoTurnoExtensions
{
    public static bool EsTerminal(this EstadoTurno estado)
        => estado is EstadoTurno.Atendido or EstadoTurno.Cancelado or EstadoTurno.Ausente;

    public static bool PuedeReprogramarse(this EstadoTurno estado)
        => estado is EstadoTurno.Reservado or EstadoTurno.Confirmado;

    public static bool EsTransicionValida(EstadoTurno actual, EstadoTurno nuevo)
        => actual switch
        {
            EstadoTurno.Reservado => nuevo is EstadoTurno.Confirmado or EstadoTurno.Cancelado,
            EstadoTurno.Confirmado => nuevo is EstadoTurno.Atendido or EstadoTurno.Ausente or EstadoTurno.Cancelado,
            _ => false
        };
}

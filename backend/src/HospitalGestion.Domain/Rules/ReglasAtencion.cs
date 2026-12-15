using System.Collections.Generic;
using System.Linq;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Domain.Rules;

public static class ReglasAtencion
{
    public static bool PuedeCerrarse(EstadoTurno estadoTurno)
        => estadoTurno == EstadoTurno.Atendido;

    public static bool PuedeReabrirse(EstadoAtencion estadoActual)
        => estadoActual != EstadoAtencion.Cerrada;

    public static bool RecetaTieneItemsValidos<T>(IEnumerable<T>? items)
        => items is not null && items.Any();
}

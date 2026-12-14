using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Domain.Rules;

public static class ReglasHorarias
{
    public static bool RangoValido(TimeOnly inicio, TimeOnly fin) => inicio < fin;

    public static bool RangoValido(DateTime inicio, DateTime fin) => inicio < fin;

    public static bool SeSuperponen(TimeOnly inicioA, TimeOnly finA, TimeOnly inicioB, TimeOnly finB)
        => inicioA < finB && inicioB < finA;

    public static bool SeSuperponen(DateTime inicioA, DateTime finA, DateTime inicioB, DateTime finB)
        => inicioA < finB && inicioB < finA;

    public static bool FranjaContenida(TimeOnly franjaInicio, TimeOnly franjaFin, TimeOnly inicio, TimeOnly fin)
        => franjaInicio >= inicio && franjaFin <= fin;

    public static bool EstaAlineada(TimeOnly inicioTurno, TimeOnly inicioFranja, int duracionMinutos)
    {
        if (duracionMinutos <= 0)
        {
            return false;
        }

        var minutosDesdeInicio = (inicioTurno.ToTimeSpan() - inicioFranja.ToTimeSpan()).TotalMinutes;

        return minutosDesdeInicio >= 0 && minutosDesdeInicio % duracionMinutos == 0;
    }

    public static DiaSemana ADiaSemana(DayOfWeek dia) => dia switch
    {
        DayOfWeek.Monday => DiaSemana.Lunes,
        DayOfWeek.Tuesday => DiaSemana.Martes,
        DayOfWeek.Wednesday => DiaSemana.Miercoles,
        DayOfWeek.Thursday => DiaSemana.Jueves,
        DayOfWeek.Friday => DiaSemana.Viernes,
        DayOfWeek.Saturday => DiaSemana.Sabado,
        DayOfWeek.Sunday => DiaSemana.Domingo,
        _ => throw new ArgumentOutOfRangeException(nameof(dia))
    };
}

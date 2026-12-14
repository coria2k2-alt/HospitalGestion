using HospitalGestion.Application.Interfaces.Time;
using HospitalGestion.Domain.Enums;
using Microsoft.Extensions.Options;

namespace HospitalGestion.Infrastructure.Time;

public sealed class RelojHospitalario : IRelojHospitalario
{
    private readonly TimeZoneInfo _zonaHoraria;

    public RelojHospitalario(IOptions<AgendaOptions> options)
    {
        _zonaHoraria = ZonaHorariaResolver.Resolver(options.Value.ZonaHoraria);
    }

    public DateTime AhoraUtc() => DateTime.UtcNow;

    public DateTime AHoraLocal(DateTime utc)
    {
        var utcEspecificado = DateTime.SpecifyKind(utc, DateTimeKind.Utc);
        return TimeZoneInfo.ConvertTimeFromUtc(utcEspecificado, _zonaHoraria);
    }

    public DateTime AUtc(DateOnly fecha, TimeOnly hora)
    {
        var local = DateTime.SpecifyKind(fecha.ToDateTime(hora), DateTimeKind.Unspecified);
        return TimeZoneInfo.ConvertTimeToUtc(local, _zonaHoraria);
    }

    public DiaSemana ObtenerDiaLocal(DateTime utc)
        => ADiaSemana(AHoraLocal(utc).DayOfWeek);

    private static DiaSemana ADiaSemana(DayOfWeek dia) => dia switch
    {
        DayOfWeek.Monday => DiaSemana.Lunes,
        DayOfWeek.Tuesday => DiaSemana.Martes,
        DayOfWeek.Wednesday => DiaSemana.Miercoles,
        DayOfWeek.Thursday => DiaSemana.Jueves,
        DayOfWeek.Friday => DiaSemana.Viernes,
        DayOfWeek.Saturday => DiaSemana.Sabado,
        _ => DiaSemana.Domingo
    };
}

using HospitalGestion.Application.Interfaces.Time;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Tests.Application.Fakes;

public class FakeRelojHospitalario : IRelojHospitalario
{
    private readonly TimeSpan _desfaseLocal = TimeSpan.FromHours(-3);

    public FakeRelojHospitalario(DateTime ahoraUtc)
    {
        Ahora = DateTime.SpecifyKind(ahoraUtc, DateTimeKind.Utc);
    }

    public DateTime Ahora { get; set; }

    public DateTime AhoraUtc() => Ahora;

    public DateTime AHoraLocal(DateTime utc) => DateTime.SpecifyKind(utc, DateTimeKind.Utc).Add(_desfaseLocal);

    public DateTime AUtc(DateOnly fecha, TimeOnly hora)
    {
        var local = fecha.ToDateTime(hora);
        return DateTime.SpecifyKind(local - _desfaseLocal, DateTimeKind.Utc);
    }

    public DiaSemana ObtenerDiaLocal(DateTime utc) => ReglasHorarias.ADiaSemana(AHoraLocal(utc).DayOfWeek);
}

using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Tests.Domain;

public class ReglasHorariasTests
{
    [Theory]
    [InlineData(8, 0, 9, 0, true)]
    [InlineData(9, 0, 9, 0, false)]
    [InlineData(10, 0, 9, 0, false)]
    public void RangoValido_TimeOnly_DependeDeInicioAnteriorAFin(
        int inicioHora, int inicioMinuto, int finHora, int finMinuto, bool esperado)
    {
        var inicio = new TimeOnly(inicioHora, inicioMinuto);
        var fin = new TimeOnly(finHora, finMinuto);

        Assert.Equal(esperado, ReglasHorarias.RangoValido(inicio, fin));
    }

    [Fact]
    public void RangoValido_DateTime_RechazaIgualesYDescendentes()
    {
        var inicio = new DateTime(2026, 1, 5, 9, 0, 0);
        var igual = new DateTime(2026, 1, 5, 9, 0, 0);
        var posterior = new DateTime(2026, 1, 5, 10, 0, 0);

        Assert.True(ReglasHorarias.RangoValido(inicio, posterior));
        Assert.False(ReglasHorarias.RangoValido(inicio, igual));
        Assert.False(ReglasHorarias.RangoValido(posterior, inicio));
    }

    [Theory]
    [InlineData(9, 0, 10, 0, 9, 30, 10, 30, true)]
    [InlineData(9, 0, 10, 0, 10, 0, 11, 0, false)]
    [InlineData(9, 0, 10, 0, 8, 0, 9, 0, false)]
    [InlineData(9, 0, 11, 0, 9, 30, 10, 30, true)]
    [InlineData(9, 30, 10, 30, 9, 0, 11, 0, true)]
    [InlineData(9, 0, 10, 0, 11, 0, 12, 0, false)]
    public void SeSuperponen_TimeOnly_DetectaInterseccionSinContarBordes(
        int inicioA, int minutoA, int finA, int minutoFinA,
        int inicioB, int minutoB, int finB, int minutoFinB,
        bool esperado)
    {
        var resultado = ReglasHorarias.SeSuperponen(
            new TimeOnly(inicioA, minutoA),
            new TimeOnly(finA, minutoFinA),
            new TimeOnly(inicioB, minutoB),
            new TimeOnly(finB, minutoFinB));

        Assert.Equal(esperado, resultado);
    }

    [Fact]
    public void SeSuperponen_DateTime_DetectaInterseccionYNoBordes()
    {
        var dia = new DateTime(2026, 1, 5);

        Assert.True(ReglasHorarias.SeSuperponen(
            dia.AddHours(9), dia.AddHours(10),
            dia.AddHours(9.5), dia.AddHours(11)));
        Assert.False(ReglasHorarias.SeSuperponen(
            dia.AddHours(9), dia.AddHours(10),
            dia.AddHours(10), dia.AddHours(11)));
    }

    [Theory]
    [InlineData(9, 0, 10, 0, 9, 0, 10, 0, true)]
    [InlineData(9, 30, 9, 45, 9, 0, 10, 0, true)]
    [InlineData(8, 30, 9, 30, 9, 0, 10, 0, false)]
    [InlineData(9, 30, 10, 30, 9, 0, 10, 0, false)]
    public void FranjaContenida_ExigeInicioYFinDentroDelRango(
        int franjaInicioHora, int franjaInicioMinuto,
        int franjaFinHora, int franjaFinMinuto,
        int inicioHora, int inicioMinuto,
        int finHora, int finMinuto,
        bool esperado)
    {
        var resultado = ReglasHorarias.FranjaContenida(
            new TimeOnly(franjaInicioHora, franjaInicioMinuto),
            new TimeOnly(franjaFinHora, franjaFinMinuto),
            new TimeOnly(inicioHora, inicioMinuto),
            new TimeOnly(finHora, finMinuto));

        Assert.Equal(esperado, resultado);
    }

    [Theory]
    [InlineData(9, 0, 9, 0, 30, true)]
    [InlineData(10, 0, 9, 0, 30, true)]
    [InlineData(9, 30, 9, 0, 30, true)]
    [InlineData(9, 15, 9, 0, 30, false)]
    [InlineData(8, 30, 9, 0, 30, false)]
    [InlineData(9, 0, 9, 0, 0, false)]
    [InlineData(9, 0, 9, 0, -30, false)]
    public void EstaAlineada_ExigeDuracionPositivaYMultiploDesdeInicio(
        int turnoHora, int turnoMinuto,
        int franjaHora, int franjaMinuto,
        int duracionMinutos, bool esperado)
    {
        var resultado = ReglasHorarias.EstaAlineada(
            new TimeOnly(turnoHora, turnoMinuto),
            new TimeOnly(franjaHora, franjaMinuto),
            duracionMinutos);

        Assert.Equal(esperado, resultado);
    }

    [Theory]
    [InlineData(DayOfWeek.Monday, DiaSemana.Lunes)]
    [InlineData(DayOfWeek.Tuesday, DiaSemana.Martes)]
    [InlineData(DayOfWeek.Wednesday, DiaSemana.Miercoles)]
    [InlineData(DayOfWeek.Thursday, DiaSemana.Jueves)]
    [InlineData(DayOfWeek.Friday, DiaSemana.Viernes)]
    [InlineData(DayOfWeek.Saturday, DiaSemana.Sabado)]
    [InlineData(DayOfWeek.Sunday, DiaSemana.Domingo)]
    public void ADiaSemana_MapeaTodosLosDias(DayOfWeek dia, DiaSemana esperado)
    {
        Assert.Equal(esperado, ReglasHorarias.ADiaSemana(dia));
    }

    [Fact]
    public void ADiaSemana_LanzaExcepcionParaValorInvalido()
    {
        Assert.Throws<ArgumentOutOfRangeException>(() => ReglasHorarias.ADiaSemana((DayOfWeek)99));
    }
}

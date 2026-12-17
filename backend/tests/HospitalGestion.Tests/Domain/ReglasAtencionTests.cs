using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Tests.Domain;

public class ReglasAtencionTests
{
    [Theory]
    [InlineData(EstadoTurno.Atendido, true)]
    [InlineData(EstadoTurno.Reservado, false)]
    [InlineData(EstadoTurno.Confirmado, false)]
    [InlineData(EstadoTurno.Cancelado, false)]
    [InlineData(EstadoTurno.Ausente, false)]
    public void PuedeCerrarse_SoloConTurnoAtendido(EstadoTurno estado, bool esperado)
    {
        Assert.Equal(esperado, ReglasAtencion.PuedeCerrarse(estado));
    }

    [Fact]
    public void PuedeReabrirse_SoloFallaSiLaAtencionEstaCerrada()
    {
        Assert.True(ReglasAtencion.PuedeReabrirse(EstadoAtencion.EnCurso));
        Assert.True(ReglasAtencion.PuedeReabrirse(EstadoAtencion.Cancelada));
        Assert.False(ReglasAtencion.PuedeReabrirse(EstadoAtencion.Cerrada));
    }

    [Fact]
    public void RecetaTieneItemsValidos_ExigeColeccionConAlMenosUnElemento()
    {
        Assert.False(ReglasAtencion.RecetaTieneItemsValidos<string>(null));
        Assert.False(ReglasAtencion.RecetaTieneItemsValidos(Array.Empty<string>()));
        Assert.True(ReglasAtencion.RecetaTieneItemsValidos(new[] { "Ibuprofeno" }));
    }
}

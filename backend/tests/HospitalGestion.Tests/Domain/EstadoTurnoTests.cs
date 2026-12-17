using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Domain.Rules;

namespace HospitalGestion.Tests.Domain;

public class EstadoTurnoTests
{
    [Theory]
    [InlineData(EstadoTurno.Atendido, true)]
    [InlineData(EstadoTurno.Cancelado, true)]
    [InlineData(EstadoTurno.Ausente, true)]
    [InlineData(EstadoTurno.Reservado, false)]
    [InlineData(EstadoTurno.Confirmado, false)]
    public void EsTerminal_ReconoceLosEstadosFinales(EstadoTurno estado, bool esperado)
    {
        Assert.Equal(esperado, estado.EsTerminal());
    }

    [Theory]
    [InlineData(EstadoTurno.Reservado, true)]
    [InlineData(EstadoTurno.Confirmado, true)]
    [InlineData(EstadoTurno.Atendido, false)]
    [InlineData(EstadoTurno.Cancelado, false)]
    [InlineData(EstadoTurno.Ausente, false)]
    public void PuedeReprogramarse_SoloAntesDeFinalizar(EstadoTurno estado, bool esperado)
    {
        Assert.Equal(esperado, estado.PuedeReprogramarse());
    }

    [Theory]
    [InlineData(EstadoTurno.Reservado, EstadoTurno.Confirmado, true)]
    [InlineData(EstadoTurno.Reservado, EstadoTurno.Cancelado, true)]
    [InlineData(EstadoTurno.Reservado, EstadoTurno.Atendido, false)]
    [InlineData(EstadoTurno.Reservado, EstadoTurno.Ausente, false)]
    [InlineData(EstadoTurno.Confirmado, EstadoTurno.Atendido, true)]
    [InlineData(EstadoTurno.Confirmado, EstadoTurno.Ausente, true)]
    [InlineData(EstadoTurno.Confirmado, EstadoTurno.Cancelado, true)]
    [InlineData(EstadoTurno.Confirmado, EstadoTurno.Reservado, false)]
    [InlineData(EstadoTurno.Atendido, EstadoTurno.Cancelado, false)]
    [InlineData(EstadoTurno.Cancelado, EstadoTurno.Reservado, false)]
    [InlineData(EstadoTurno.Ausente, EstadoTurno.Confirmado, false)]
    public void EsTransicionValida_RespetaLaMatrizDeEstados(
        EstadoTurno actual, EstadoTurno nuevo, bool esperado)
    {
        Assert.Equal(esperado, EstadoTurnoExtensions.EsTransicionValida(actual, nuevo));
    }

    [Fact]
    public void Turno_PuedeTransicionarA_DelegaEnLaReglaDeEstados()
    {
        var turno = new Turno { Estado = EstadoTurno.Reservado };

        Assert.True(turno.PuedeTransicionarA(EstadoTurno.Confirmado));
        Assert.False(turno.PuedeTransicionarA(EstadoTurno.Atendido));
    }

    [Fact]
    public void Turno_SeSuperponeCon_DelegaEnLasReglasHorarias()
    {
        var turno = new Turno
        {
            FechaHoraInicio = new DateTime(2026, 1, 5, 9, 0, 0, DateTimeKind.Utc),
            FechaHoraFin = new DateTime(2026, 1, 5, 9, 30, 0, DateTimeKind.Utc)
        };

        Assert.True(turno.SeSuperponeCon(
            new DateTime(2026, 1, 5, 9, 15, 0, DateTimeKind.Utc),
            new DateTime(2026, 1, 5, 9, 45, 0, DateTimeKind.Utc)));
        Assert.False(turno.SeSuperponeCon(
            new DateTime(2026, 1, 5, 9, 30, 0, DateTimeKind.Utc),
            new DateTime(2026, 1, 5, 10, 0, 0, DateTimeKind.Utc)));
    }
}

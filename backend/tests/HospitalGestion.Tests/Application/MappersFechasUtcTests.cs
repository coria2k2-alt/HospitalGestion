using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Tests.Application;

public class MappersFechasUtcTests
{
    [Fact]
    public void TurnoMapper_FechasUnspecified_LasMarcaComoUtc()
    {
        var turno = new Turno
        {
            FechaHoraInicio = new DateTime(2030, 1, 2, 12, 0, 0, DateTimeKind.Unspecified),
            FechaHoraFin = new DateTime(2030, 1, 2, 12, 30, 0, DateTimeKind.Unspecified),
            FechaCreacion = new DateTime(2029, 12, 1, 13, 18, 40, DateTimeKind.Unspecified),
            FechaActualizacion = new DateTime(2029, 12, 2, 10, 18, 40, DateTimeKind.Unspecified)
        };

        var dto = TurnoMapper.ToDto(turno);

        Assert.Equal(DateTimeKind.Utc, dto.FechaHoraInicio.Kind);
        Assert.Equal(DateTimeKind.Utc, dto.FechaHoraFin.Kind);
        Assert.Equal(DateTimeKind.Utc, dto.FechaCreacion.Kind);
        Assert.Equal(DateTimeKind.Utc, dto.FechaActualizacion.Kind);
        Assert.Equal(turno.FechaHoraInicio.Ticks, dto.FechaHoraInicio.Ticks);
        Assert.Equal(turno.FechaHoraFin.Ticks, dto.FechaHoraFin.Ticks);
        Assert.Equal(turno.FechaCreacion.Ticks, dto.FechaCreacion.Ticks);
        Assert.Equal(turno.FechaActualizacion.Ticks, dto.FechaActualizacion.Ticks);
    }

    [Fact]
    public void TurnoMapper_FechasUtc_LasConserva()
    {
        var inicio = new DateTime(2030, 1, 2, 12, 0, 0, DateTimeKind.Utc);
        var fin = inicio.AddMinutes(30);
        var creacion = new DateTime(2029, 12, 1, 13, 18, 40, DateTimeKind.Utc);
        var actualizacion = new DateTime(2029, 12, 2, 10, 18, 40, DateTimeKind.Utc);
        var turno = new Turno
        {
            FechaHoraInicio = inicio,
            FechaHoraFin = fin,
            FechaCreacion = creacion,
            FechaActualizacion = actualizacion
        };

        var dto = TurnoMapper.ToDto(turno);

        Assert.Equal(inicio, dto.FechaHoraInicio);
        Assert.Equal(fin, dto.FechaHoraFin);
        Assert.Equal(creacion, dto.FechaCreacion);
        Assert.Equal(actualizacion, dto.FechaActualizacion);
        Assert.Equal(DateTimeKind.Utc, dto.FechaHoraInicio.Kind);
        Assert.Equal(DateTimeKind.Utc, dto.FechaCreacion.Kind);
    }

    [Fact]
    public void AtencionMedicaMapper_FechasUnspecified_LasMarcaComoUtc()
    {
        var atencion = new AtencionMedica
        {
            Estado = EstadoAtencion.EnCurso,
            FechaCreacion = new DateTime(2029, 12, 1, 13, 18, 40, DateTimeKind.Unspecified),
            FechaCierre = new DateTime(2029, 12, 1, 14, 0, 0, DateTimeKind.Unspecified)
        };

        var dto = AtencionMedicaMapper.ToDto(atencion);

        Assert.Equal(DateTimeKind.Utc, dto.FechaCreacion.Kind);
        Assert.Equal(DateTimeKind.Utc, dto.FechaCierre?.Kind);
        Assert.Equal(atencion.FechaCreacion.Ticks, dto.FechaCreacion.Ticks);
        Assert.Equal(atencion.FechaCierre?.Ticks, dto.FechaCierre?.Ticks);
    }

    [Fact]
    public void AtencionMedicaMapper_FechaCierreNula_LaConservaNula()
    {
        var atencion = new AtencionMedica
        {
            Estado = EstadoAtencion.EnCurso,
            FechaCreacion = new DateTime(2029, 12, 1, 13, 18, 40, DateTimeKind.Unspecified),
            FechaCierre = null
        };

        var dto = AtencionMedicaMapper.ToDto(atencion);

        Assert.Equal(DateTimeKind.Utc, dto.FechaCreacion.Kind);
        Assert.Null(dto.FechaCierre);
    }

    [Fact]
    public void RecetaMedicaMapper_FechaEmisionUnspecified_LaMarcaComoUtc()
    {
        var receta = new RecetaMedica
        {
            FechaEmision = new DateTime(2026, 2, 3, 14, 30, 0, DateTimeKind.Unspecified)
        };

        var dto = RecetaMedicaMapper.ToDto(receta);

        Assert.Equal(DateTimeKind.Utc, dto.FechaEmision.Kind);
        Assert.Equal(receta.FechaEmision.Ticks, dto.FechaEmision.Ticks);
    }

    [Fact]
    public void RecetaMedicaMapper_FechaEmisionUtc_LaConserva()
    {
        var fechaEmision = new DateTime(2026, 2, 3, 14, 30, 0, DateTimeKind.Utc);
        var receta = new RecetaMedica
        {
            FechaEmision = fechaEmision
        };

        var dto = RecetaMedicaMapper.ToDto(receta);

        Assert.Equal(fechaEmision, dto.FechaEmision);
        Assert.Equal(DateTimeKind.Utc, dto.FechaEmision.Kind);
    }
}

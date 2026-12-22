using HospitalGestion.Application.DTOs.Disponibilidades;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class DisponibilidadHorariaServiceTests
{
    private static (DisponibilidadHorariaService Servicio, InMemoryDisponibilidadHorariaRepository Disponibilidades)
        CrearServicio(
            Medico? medico = null,
            Especialidad? especialidad = null,
            params DisponibilidadHoraria[] iniciales)
    {
        medico ??= DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        especialidad ??= DatosPrueba.Especialidad();
        var disponibilidades = new InMemoryDisponibilidadHorariaRepository(iniciales);
        var servicio = new DisponibilidadHorariaService(
            disponibilidades,
            new InMemoryEspecialidadRepository(especialidad),
            new InMemoryMedicoRepository(medico));
        return (servicio, disponibilidades);
    }

    private static CrearDisponibilidadHorariaRequestDto CrearRequest() => new()
    {
        MedicoId = 1,
        EspecialidadId = 1,
        Dia = DiaSemana.Lunes,
        HoraInicio = new TimeOnly(9, 0),
        HoraFin = new TimeOnly(11, 0),
        Activa = true
    };

    private static DisponibilidadHoraria Disponibilidad(
        int id = 1,
        TimeOnly? inicio = null,
        TimeOnly? fin = null,
        bool activa = true,
        DiaSemana dia = DiaSemana.Lunes)
        => new()
        {
            Id = id,
            MedicoId = 1,
            EspecialidadId = 1,
            Dia = dia,
            HoraInicio = inicio ?? new TimeOnly(9, 0),
            HoraFin = fin ?? new TimeOnly(10, 0),
            Activa = activa
        };

    [Fact]
    public async Task CrearAsync_AdministradorConDatosValidos_CreaFranja()
    {
        var (servicio, disponibilidades) = CrearServicio();

        var dto = await servicio.CrearAsync(CrearRequest(), DatosPrueba.Administrador());

        Assert.Equal(1, dto.Id);
        Assert.Equal(DiaSemana.Lunes, dto.Dia);
        Assert.Equal(new TimeOnly(9, 0), dto.HoraInicio);
        Assert.Equal(new TimeOnly(11, 0), dto.HoraFin);
        Assert.True(dto.Activa);
        Assert.Single(disponibilidades.Disponibilidades);
    }

    [Fact]
    public async Task CrearAsync_MedicoDueno_PermiteGestionarSuAgenda()
    {
        var (servicio, _) = CrearServicio();

        var dto = await servicio.CrearAsync(CrearRequest(), DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(1, dto.MedicoId);
    }

    [Fact]
    public async Task CrearAsync_MedicoAjenoOPaciente_LanzaForbidden()
    {
        var (servicio, _) = CrearServicio();

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(CrearRequest(), DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(CrearRequest(), DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task CrearAsync_MedicoInactivo_LanzaValidation()
    {
        var medico = DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        medico.Usuario.Estado = EstadoUsuario.Inactivo;
        var (servicio, _) = CrearServicio(medico: medico);

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(CrearRequest(), DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CrearAsync_EspecialidadInexistenteOInactiva_LanzaExcepciones()
    {
        var (servicio, _) = CrearServicio(especialidad: DatosPrueba.Especialidad(1, "Inactiva", 30, activa: false));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(CrearRequest(), DatosPrueba.Administrador()));

        var (servicioInexistente, _) = CrearServicio();
        var request = CrearRequest();
        request.EspecialidadId = 99;
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicioInexistente.CrearAsync(request, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CrearAsync_DiaInvalido_RangoInvalidoOFranjaCorta_LanzaValidation()
    {
        var (servicio, _) = CrearServicio();

        var diaInvalido = CrearRequest();
        diaInvalido.Dia = (DiaSemana)99;
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(diaInvalido, DatosPrueba.Administrador()));

        var rangoInvertido = CrearRequest();
        rangoInvertido.HoraInicio = new TimeOnly(11, 0);
        rangoInvertido.HoraFin = new TimeOnly(10, 0);
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(rangoInvertido, DatosPrueba.Administrador()));

        var rangoIgual = CrearRequest();
        rangoIgual.HoraFin = rangoIgual.HoraInicio;
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(rangoIgual, DatosPrueba.Administrador()));

        var franjaCorta = CrearRequest();
        franjaCorta.HoraInicio = new TimeOnly(9, 0);
        franjaCorta.HoraFin = new TimeOnly(9, 20);
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(franjaCorta, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CrearAsync_FranjaSuperpuestaActiva_LanzaConflict()
    {
        var (servicio, _) = CrearServicio(iniciales: Disponibilidad(1, new TimeOnly(9, 0), new TimeOnly(10, 0)));
        var request = CrearRequest();
        request.HoraInicio = new TimeOnly(9, 30);
        request.HoraFin = new TimeOnly(10, 30);

        await Assert.ThrowsAsync<ConflictException>(() =>
            servicio.CrearAsync(request, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CrearAsync_FranjaAdyacenteOInactivaSuperpuesta_SePermite()
    {
        var (servicio, disponibilidades) = CrearServicio(
            iniciales: Disponibilidad(1, new TimeOnly(9, 0), new TimeOnly(10, 0)));

        var adyacente = CrearRequest();
        adyacente.HoraInicio = new TimeOnly(10, 0);
        adyacente.HoraFin = new TimeOnly(11, 0);
        await servicio.CrearAsync(adyacente, DatosPrueba.Administrador());

        var inactiva = CrearRequest();
        inactiva.HoraInicio = new TimeOnly(9, 30);
        inactiva.HoraFin = new TimeOnly(10, 30);
        inactiva.Activa = false;
        await servicio.CrearAsync(inactiva, DatosPrueba.Administrador());

        Assert.Equal(3, disponibilidades.Disponibilidades.Count);
    }

    [Fact]
    public async Task ActualizarAsync_ExcluyeLaPropiaFranjaDelControlDeSuperposicion()
    {
        var (servicio, _) = CrearServicio(
            iniciales: Disponibilidad(1, new TimeOnly(9, 0), new TimeOnly(10, 0)));

        var dto = await servicio.ActualizarAsync(1, new ActualizarDisponibilidadHorariaRequestDto
        {
            EspecialidadId = 1,
            Dia = DiaSemana.Martes,
            HoraInicio = new TimeOnly(9, 0),
            HoraFin = new TimeOnly(11, 0),
            Activa = true
        }, DatosPrueba.Administrador());

        Assert.Equal(DiaSemana.Martes, dto.Dia);
        Assert.Equal(new TimeOnly(11, 0), dto.HoraFin);
    }

    [Fact]
    public async Task ActualizarAsync_FranjaSuperpuestaConOtra_LanzaConflictEInesistenteNotFound()
    {
        var (servicio, _) = CrearServicio(
            iniciales: new[]
            {
                Disponibilidad(1, new TimeOnly(9, 0), new TimeOnly(10, 0)),
                Disponibilidad(2, new TimeOnly(10, 0), new TimeOnly(11, 0))
            });

        await Assert.ThrowsAsync<ConflictException>(() => servicio.ActualizarAsync(1,
            new ActualizarDisponibilidadHorariaRequestDto
            {
                EspecialidadId = 1,
                Dia = DiaSemana.Lunes,
                HoraInicio = new TimeOnly(9, 30),
                HoraFin = new TimeOnly(10, 30),
                Activa = true
            }, DatosPrueba.Administrador()));

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.ActualizarAsync(99,
            new ActualizarDisponibilidadHorariaRequestDto
            {
                EspecialidadId = 1,
                Dia = DiaSemana.Lunes,
                HoraInicio = new TimeOnly(9, 0),
                HoraFin = new TimeOnly(10, 0)
            }, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CambiarEstadoAsync_ValidarSuperposicionYPermiso()
    {
        var (servicio, _) = CrearServicio(
            iniciales: new[]
            {
                Disponibilidad(1, new TimeOnly(9, 0), new TimeOnly(10, 0), activa: false),
                Disponibilidad(2, new TimeOnly(9, 30), new TimeOnly(10, 30), activa: true)
            });

        await Assert.ThrowsAsync<ConflictException>(() =>
            servicio.CambiarEstadoAsync(1, true, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CambiarEstadoAsync(2, false, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.CambiarEstadoAsync(99, false, DatosPrueba.Administrador()));

        await servicio.CambiarEstadoAsync(2, false, DatosPrueba.MedicoSolicitante(10));
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_AdministradorYMedicoDueno_PermitenLectura()
    {
        var (servicio, _) = CrearServicio(iniciales: Disponibilidad(1));

        var comoAdmin = await servicio.ObtenerPorMedicoAsync(1, null, DatosPrueba.Administrador());
        var comoDueno = await servicio.ObtenerPorMedicoAsync(1, true, DatosPrueba.MedicoSolicitante(10));

        Assert.Single(comoAdmin);
        Assert.Single(comoDueno);
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_MedicoAjenoOPaciente_LanzaForbidden()
    {
        var (servicio, _) = CrearServicio(iniciales: Disponibilidad(1));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorMedicoAsync(1, null, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorMedicoAsync(1, null, DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ObtenerPorIdAsync_Inexistente_LanzaNotFound()
    {
        var (servicio, _) = CrearServicio();

        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ObtenerPorIdAsync(99, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ObtenerPorIdAsync_ValidaPertenenciaDelMedico()
    {
        var (servicio, _) = CrearServicio(iniciales: Disponibilidad(1));

        var comoAdmin = await servicio.ObtenerPorIdAsync(1, DatosPrueba.Administrador());
        var comoDueno = await servicio.ObtenerPorIdAsync(1, DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(1, comoAdmin.Id);
        Assert.Equal(1, comoDueno.Id);
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorIdAsync(1, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorIdAsync(1, DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_PropagaCancellationToken()
    {
        var (servicio, disponibilidades) = CrearServicio(iniciales: Disponibilidad(1));
        using var cts = new CancellationTokenSource();

        await servicio.ObtenerPorMedicoAsync(1, null, DatosPrueba.Administrador(), cts.Token);
        Assert.Equal(cts.Token, disponibilidades.UltimoToken);

        using var cancelado = new CancellationTokenSource();
        await cancelado.CancelAsync();
        await Assert.ThrowsAsync<OperationCanceledException>(() =>
            servicio.ObtenerPorMedicoAsync(1, null, DatosPrueba.Administrador(), cancelado.Token));
    }
}

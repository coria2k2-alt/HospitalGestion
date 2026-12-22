using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class MedicoServiceTests
{
    private static MedicoService CrearServicio(
        IEnumerable<Medico> medicos,
        IEnumerable<DisponibilidadHoraria> disponibilidades,
        params Especialidad[] especialidades)
    {
        var disponibilidadesLista = disponibilidades.ToList();

        return new(
            new InMemoryMedicoRepository(medicos, disponibilidadesLista),
            new InMemoryEspecialidadRepository(especialidades),
            new InMemoryDisponibilidadHorariaRepository(disponibilidadesLista.ToArray()));
    }

    private static DisponibilidadHoraria Disponibilidad(
        int medicoId,
        int especialidadId,
        bool activa = true) => new()
        {
            MedicoId = medicoId,
            EspecialidadId = especialidadId,
            Dia = DiaSemana.Lunes,
            HoraInicio = new TimeOnly(9, 0),
            HoraFin = new TimeOnly(11, 0),
            Activa = activa
        };

    [Fact]
    public async Task ObtenerActivosPorEspecialidadAsync_DevuelveSoloActivosConDisponibilidadActiva()
    {
        var rolMedico = DatosPrueba.RolMedico();
        var activo = DatosPrueba.Medico(1, 10, rolMedico, "MAT-001");
        var inactivo = DatosPrueba.Medico(2, 11, rolMedico, "MAT-002");
        inactivo.Usuario.Estado = EstadoUsuario.Inactivo;
        var sinDisponibilidad = DatosPrueba.Medico(3, 12, rolMedico, "MAT-003");
        var disponibleInactiva = DatosPrueba.Medico(4, 13, rolMedico, "MAT-004");
        var otraEspecialidad = DatosPrueba.Medico(5, 14, rolMedico, "MAT-005");

        var servicio = CrearServicio(
            new[] { activo, inactivo, sinDisponibilidad, disponibleInactiva, otraEspecialidad },
            new[]
            {
                Disponibilidad(1, 1),
                Disponibilidad(2, 1),
                Disponibilidad(4, 1, activa: false),
                Disponibilidad(5, 2)
            },
            DatosPrueba.Especialidad(1, "Clínica Médica"),
            DatosPrueba.Especialidad(2, "Cardiología"));

        var resultado = await servicio.ObtenerActivosPorEspecialidadAsync(1);

        var dto = Assert.Single(resultado);
        Assert.Equal(1, dto.Id);
        Assert.Equal("Dr Médico1", dto.NombreCompleto);
        Assert.Equal("MAT-001", dto.Matricula);
    }

    [Fact]
    public async Task ObtenerActivosPorEspecialidadAsync_SinMedicosDevuelveListaVacia()
    {
        var servicio = CrearServicio(
            Array.Empty<Medico>(),
            Array.Empty<DisponibilidadHoraria>(),
            DatosPrueba.Especialidad(1));

        var resultado = await servicio.ObtenerActivosPorEspecialidadAsync(1);

        Assert.Empty(resultado);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public async Task ObtenerActivosPorEspecialidadAsync_EspecialidadInvalida_LanzaValidation(int especialidadId)
    {
        var servicio = CrearServicio(
            Array.Empty<Medico>(),
            Array.Empty<DisponibilidadHoraria>(),
            DatosPrueba.Especialidad(1));

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerActivosPorEspecialidadAsync(especialidadId));
    }

    [Fact]
    public async Task ObtenerActivosPorEspecialidadAsync_EspecialidadInexistente_LanzaNotFound()
    {
        var servicio = CrearServicio(
            Array.Empty<Medico>(),
            Array.Empty<DisponibilidadHoraria>(),
            DatosPrueba.Especialidad(1));

        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ObtenerActivosPorEspecialidadAsync(99));
    }

    [Fact]
    public async Task ObtenerActivosPorEspecialidadAsync_EspecialidadInactiva_LanzaValidation()
    {
        var servicio = CrearServicio(
            Array.Empty<Medico>(),
            Array.Empty<DisponibilidadHoraria>(),
            DatosPrueba.Especialidad(1, "Inactiva", 30, activa: false));

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerActivosPorEspecialidadAsync(1));
    }

    [Fact]
    public async Task ObtenerParaGestionAsync_DevuelveTodosLosMedicosConSusEspecialidadesActivas()
    {
        var rolMedico = DatosPrueba.RolMedico();
        var activo = DatosPrueba.Medico(1, 10, rolMedico, "MAT-001");
        var inactivo = DatosPrueba.Medico(2, 11, rolMedico, "MAT-002");
        inactivo.Usuario.Estado = EstadoUsuario.Inactivo;
        var sinAgenda = DatosPrueba.Medico(3, 12, rolMedico, "MAT-003");

        var servicio = CrearServicio(
            new[] { activo, inactivo, sinAgenda },
            new[]
            {
                Disponibilidad(1, 1),
                Disponibilidad(1, 2),
                Disponibilidad(1, 1),
                Disponibilidad(1, 1, activa: false),
                Disponibilidad(2, 1)
            },
            DatosPrueba.Especialidad(1, "Clínica Médica"),
            DatosPrueba.Especialidad(2, "Cardiología", activa: false));

        var resultado = await servicio.ObtenerParaGestionAsync();

        Assert.Equal(3, resultado.Count);

        var dtoActivo = Assert.Single(resultado, medico => medico.Id == 1);
        Assert.Equal(10, dtoActivo.UsuarioId);
        Assert.Equal("Dr Médico1", dtoActivo.NombreCompleto);
        Assert.Equal("medico1@hospital.local", dtoActivo.Email);
        Assert.Equal(activo.Usuario.Dni, dtoActivo.Dni);
        Assert.Equal("MAT-001", dtoActivo.Matricula);
        Assert.Equal("1144445555", dtoActivo.TelefonoContacto);
        Assert.Equal(EstadoUsuario.Activo, dtoActivo.Estado);
        Assert.Equal(["Clínica Médica"], dtoActivo.Especialidades);

        var dtoInactivo = Assert.Single(resultado, medico => medico.Id == 2);
        Assert.Equal(EstadoUsuario.Inactivo, dtoInactivo.Estado);
        Assert.Equal(["Clínica Médica"], dtoInactivo.Especialidades);

        var dtoSinAgenda = Assert.Single(resultado, medico => medico.Id == 3);
        Assert.Empty(dtoSinAgenda.Especialidades);
    }

    [Fact]
    public async Task ObtenerParaGestionAsync_ExponeEspecialidadAsignadaSinAlterarEspecialidadesDeAgenda()
    {
        var rolMedico = DatosPrueba.RolMedico();
        var medico = DatosPrueba.Medico(1, 10, rolMedico, "MAT-001");
        var especialidadAsignada = DatosPrueba.Especialidad(2, "Cardiología");
        medico.EspecialidadId = 2;
        medico.Especialidad = especialidadAsignada;

        var servicio = CrearServicio(
            new[] { medico },
            Array.Empty<DisponibilidadHoraria>(),
            DatosPrueba.Especialidad(1, "Clínica Médica"),
            especialidadAsignada);

        var resultado = await servicio.ObtenerParaGestionAsync();

        var dto = Assert.Single(resultado);
        Assert.Equal(2, dto.EspecialidadAsignadaId);
        Assert.Equal("Cardiología", dto.EspecialidadAsignadaNombre);
        Assert.Empty(dto.Especialidades);
    }

    [Fact]
    public async Task ObtenerParaGestionAsync_SinMedicosDevuelveListaVacia()
    {
        var servicio = CrearServicio(
            Array.Empty<Medico>(),
            Array.Empty<DisponibilidadHoraria>());

        var resultado = await servicio.ObtenerParaGestionAsync();

        Assert.Empty(resultado);
    }

    [Fact]
    public async Task ObtenerParaGestionAsync_PropagaElTokenYRespetaLaCancelacion()
    {
        var medicoRepo = new InMemoryMedicoRepository(
            DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico(), "MAT-001"));
        var disponibilidadRepo = new InMemoryDisponibilidadHorariaRepository();
        var servicio = new MedicoService(
            medicoRepo,
            new InMemoryEspecialidadRepository(),
            disponibilidadRepo);
        using var cts = new CancellationTokenSource();

        await servicio.ObtenerParaGestionAsync(cts.Token);

        Assert.Equal(cts.Token, medicoRepo.UltimoToken);
        Assert.Equal(cts.Token, disponibilidadRepo.UltimoToken);

        using var cancelado = new CancellationTokenSource();
        cancelado.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.ObtenerParaGestionAsync(cancelado.Token));
    }
}

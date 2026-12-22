using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class HistoriaClinicaMedicoTests
{
    private static readonly DateTime AhoraBase = new(2026, 1, 5, 11, 0, 0, DateTimeKind.Utc);

    private static (
        AtencionMedicaService Servicio,
        InMemoryPacienteRepository Pacientes,
        InMemoryAtencionMedicaRepository Atenciones,
        InMemoryEntradaHistoriaClinicaRepository Historia,
        InMemoryMedicoRepository Medicos)
        CrearServicio(
            Medico? medico = null,
            Paciente[]? pacientes = null,
            (int MedicoId, int PacienteId)[]? vinculos = null,
            AtencionMedica[]? atenciones = null,
            EntradaHistoriaClinica[]? entradas = null)
    {
        var medicoActual = medico ?? DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        var pacientesRepo = new InMemoryPacienteRepository(pacientes ?? Array.Empty<Paciente>());
        foreach (var vinculo in vinculos ?? Array.Empty<(int, int)>())
        {
            pacientesRepo.RegistrarVinculo(vinculo.MedicoId, vinculo.PacienteId);
        }

        var atencionesRepo = new InMemoryAtencionMedicaRepository(atenciones ?? Array.Empty<AtencionMedica>());
        var historiaRepo = new InMemoryEntradaHistoriaClinicaRepository(entradas ?? Array.Empty<EntradaHistoriaClinica>());
        var medicosRepo = new InMemoryMedicoRepository(medicoActual);

        var servicio = new AtencionMedicaService(
            atencionesRepo,
            new InMemoryTurnoRepository(),
            medicosRepo,
            pacientesRepo,
            historiaRepo,
            new FakeRelojHospitalario(AhoraBase));

        return (servicio, pacientesRepo, atencionesRepo, historiaRepo, medicosRepo);
    }

    private static Paciente Paciente(
        int id,
        int usuarioId,
        string nombre,
        string apellido,
        string dni)
    {
        var paciente = DatosPrueba.Paciente(id, usuarioId, DatosPrueba.RolPaciente());
        paciente.Usuario.Nombre = nombre;
        paciente.Usuario.Apellido = apellido;
        paciente.Usuario.Dni = dni;
        return paciente;
    }

    private static AtencionMedica Atencion(
        int id,
        int medicoId,
        int pacienteId,
        int turnoId = 1)
    {
        return new AtencionMedica
        {
            Id = id,
            TurnoId = turnoId,
            MedicoId = medicoId,
            PacienteId = pacienteId,
            Diagnostico = $"Diagnóstico {id}",
            Tratamiento = "Reposo",
            Estado = EstadoAtencion.Cerrada,
            FechaCreacion = AhoraBase.AddHours(-id),
            Medico = DatosPrueba.Medico(medicoId, 100 + medicoId, DatosPrueba.RolMedico()),
            Paciente = DatosPrueba.Paciente(pacienteId, 200 + pacienteId, DatosPrueba.RolPaciente())
        };
    }

    private static EntradaHistoriaClinica Entrada(
        int id,
        int atencionId,
        int pacienteId,
        int usuarioId = 10,
        string contenido = "Evolución")
    {
        return new EntradaHistoriaClinica
        {
            Id = id,
            AtencionMedicaId = atencionId,
            PacienteId = pacienteId,
            UsuarioId = usuarioId,
            Contenido = contenido,
            FechaCreacion = AhoraBase.AddHours(-id)
        };
    }

    [Fact]
    public async Task BuscarPacientesVinculadosAsync_DevuelveSoloVinculadosYRespetaPaginacion()
    {
        var pacientes = new[]
        {
            Paciente(1, 20, "Juan", "Pérez", "30111222"),
            Paciente(2, 21, "Ana", "Gómez", "30222333"),
            Paciente(3, 22, "Carlos", "Díaz", "30333444")
        };
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: pacientes,
            vinculos: new[] { (1, 1), (1, 2) });

        var primeraPagina = await servicio.BuscarPacientesVinculadosAsync(
            null,
            1,
            1,
            DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(2, primeraPagina.Total);
        Assert.Equal(1, primeraPagina.Pagina);
        Assert.Equal(1, primeraPagina.TamanoPagina);
        var primero = Assert.Single(primeraPagina.Pacientes);
        Assert.Equal(2, primero.PacienteId);
        Assert.Equal("Ana Gómez", primero.NombreCompleto);

        var segundaPagina = await servicio.BuscarPacientesVinculadosAsync(
            null,
            2,
            1,
            DatosPrueba.MedicoSolicitante(10));

        var segundo = Assert.Single(segundaPagina.Pacientes);
        Assert.Equal(1, segundo.PacienteId);
        Assert.Equal("Juan Pérez", segundo.NombreCompleto);
    }

    [Fact]
    public async Task BuscarPacientesVinculadosAsync_FiltraPorNombreCompletoYDni()
    {
        var pacientes = new[]
        {
            Paciente(1, 20, "Juan", "Pérez", "30111222"),
            Paciente(2, 21, "Ana", "Gómez", "30222333")
        };
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: pacientes,
            vinculos: new[] { (1, 1), (1, 2) });
        var solicitante = DatosPrueba.MedicoSolicitante(10);

        var porNombre = await servicio.BuscarPacientesVinculadosAsync("Juan Pérez", 1, 10, solicitante);
        Assert.Equal(1, porNombre.Total);
        Assert.Equal(1, Assert.Single(porNombre.Pacientes).PacienteId);

        var porDni = await servicio.BuscarPacientesVinculadosAsync("3022", 1, 10, solicitante);
        Assert.Equal(1, porDni.Total);
        Assert.Equal(2, Assert.Single(porDni.Pacientes).PacienteId);

        var sinFiltro = await servicio.BuscarPacientesVinculadosAsync("   ", 1, 10, solicitante);
        Assert.Equal(2, sinFiltro.Total);
        Assert.Equal(2, sinFiltro.Pacientes.Count);
    }

    [Fact]
    public async Task BuscarPacientesVinculadosAsync_NoDevuelvePacientesVinculadosAOtroMedico()
    {
        var pacientes = new[]
        {
            Paciente(1, 20, "Juan", "Pérez", "30111222")
        };
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: pacientes,
            vinculos: new[] { (2, 1) });

        var resultado = await servicio.BuscarPacientesVinculadosAsync(
            null,
            1,
            10,
            DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(0, resultado.Total);
        Assert.Empty(resultado.Pacientes);
    }

    [Fact]
    public async Task BuscarPacientesVinculadosAsync_RolesNoAutorizadosOSinPerfil_LanzaForbidden()
    {
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: new[] { Paciente(1, 20, "Juan", "Pérez", "30111222") });

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 1, 10, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 1, 10, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 1, 10, DatosPrueba.MedicoSolicitante(99)));
    }

    [Fact]
    public async Task BuscarPacientesVinculadosAsync_PaginacionOBusquedaInvalidas_LanzaValidation()
    {
        var (servicio, _, _, _, _) = CrearServicio();
        var solicitante = DatosPrueba.MedicoSolicitante(10);

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 0, 10, solicitante));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 1, 0, solicitante));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 1, 51, solicitante));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.BuscarPacientesVinculadosAsync(new string('a', 101), 1, 10, solicitante));
    }

    [Fact]
    public async Task ObtenerHistoriaClinicaPacienteAsync_PacienteVinculado_DevuelveHistoriaCompletaDeTodosLosMedicos()
    {
        var paciente = Paciente(1, 20, "Juan", "Pérez", "30111222");
        var atenciones = new[]
        {
            Atencion(1, medicoId: 1, pacienteId: 1, turnoId: 1),
            Atencion(2, medicoId: 2, pacienteId: 1, turnoId: 2)
        };
        var entradas = new[]
        {
            Entrada(1, atencionId: 1, pacienteId: 1, usuarioId: 10),
            Entrada(2, atencionId: 2, pacienteId: 1, usuarioId: 11)
        };
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: new[] { paciente },
            vinculos: new[] { (1, 1) },
            atenciones: atenciones,
            entradas: entradas);

        var historia = await servicio.ObtenerHistoriaClinicaPacienteAsync(
            1,
            DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(1, historia.Paciente.PacienteId);
        Assert.Equal("Juan Pérez", historia.Paciente.NombreCompleto);
        Assert.Equal("30111222", historia.Paciente.Dni);
        Assert.Equal(2, historia.Atenciones.Count);
        Assert.Contains(historia.Atenciones, atencion => atencion.Id == 1 && atencion.MedicoId == 1);
        Assert.Contains(historia.Atenciones, atencion => atencion.Id == 2 && atencion.MedicoId == 2);
        Assert.Equal(2, historia.Entradas.Count);
        Assert.Contains(historia.Entradas, entrada => entrada.Id == 1 && entrada.AtencionMedicaId == 1);
        Assert.Contains(historia.Entradas, entrada => entrada.Id == 2 && entrada.AtencionMedicaId == 2);
    }

    [Fact]
    public async Task ObtenerHistoriaClinicaPacienteAsync_PacienteNoVinculado_LanzaForbidden()
    {
        var paciente = Paciente(1, 20, "Juan", "Pérez", "30111222");
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: new[] { paciente },
            vinculos: new[] { (2, 1) });

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(1, DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task ObtenerHistoriaClinicaPacienteAsync_PacienteInexistente_LanzaNotFound()
    {
        var (servicio, _, _, _, _) = CrearServicio();

        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(99, DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task ObtenerHistoriaClinicaPacienteAsync_RolesNoAutorizadosOSinPerfil_LanzaForbidden()
    {
        var paciente = Paciente(1, 20, "Juan", "Pérez", "30111222");
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: new[] { paciente },
            vinculos: new[] { (1, 1) });

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(1, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(1, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(1, DatosPrueba.MedicoSolicitante(99)));
    }

    [Fact]
    public async Task ObtenerHistoriaClinicaPacienteAsync_PacienteIdInvalido_LanzaValidation()
    {
        var (servicio, _, _, _, _) = CrearServicio();
        var solicitante = DatosPrueba.MedicoSolicitante(10);

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(0, solicitante));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(-1, solicitante));
    }

    [Fact]
    public async Task ObtenerHistoriaClinicaPacienteAsync_SinAtencionesNiEntradas_DevuelveListasVacias()
    {
        var paciente = Paciente(1, 20, "Juan", "Pérez", "30111222");
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: new[] { paciente },
            vinculos: new[] { (1, 1) });

        var historia = await servicio.ObtenerHistoriaClinicaPacienteAsync(
            1,
            DatosPrueba.MedicoSolicitante(10));

        Assert.Empty(historia.Atenciones);
        Assert.Empty(historia.Entradas);
    }

    [Fact]
    public async Task HistoriaClinicaMedico_PropagaCancellationTokenALosRepositorios()
    {
        var paciente = Paciente(1, 20, "Juan", "Pérez", "30111222");
        var atenciones = new[] { Atencion(1, medicoId: 1, pacienteId: 1) };
        var entradas = new[] { Entrada(1, atencionId: 1, pacienteId: 1) };
        var (servicio, pacientes, atencionesRepo, historia, medicos) = CrearServicio(
            pacientes: new[] { paciente },
            vinculos: new[] { (1, 1) },
            atenciones: atenciones,
            entradas: entradas);
        using var cts = new CancellationTokenSource();
        var token = cts.Token;
        var solicitante = DatosPrueba.MedicoSolicitante(10);

        await servicio.BuscarPacientesVinculadosAsync(null, 1, 10, solicitante, token);
        Assert.Equal(token, medicos.UltimoToken);
        Assert.Equal(token, pacientes.UltimoToken);

        await servicio.ObtenerHistoriaClinicaPacienteAsync(1, solicitante, token);
        Assert.Equal(token, medicos.UltimoToken);
        Assert.Equal(token, pacientes.UltimoToken);
        Assert.Equal(token, atencionesRepo.UltimoToken);
        Assert.Equal(token, historia.UltimoToken);
    }

    [Fact]
    public async Task HistoriaClinicaMedico_TokenCancelado_LanzaOperationCanceled()
    {
        var paciente = Paciente(1, 20, "Juan", "Pérez", "30111222");
        var (servicio, _, _, _, _) = CrearServicio(
            pacientes: new[] { paciente },
            vinculos: new[] { (1, 1) });
        using var cts = new CancellationTokenSource();
        cts.Cancel();
        var solicitante = DatosPrueba.MedicoSolicitante(10);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.BuscarPacientesVinculadosAsync(null, 1, 10, solicitante, cts.Token));
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.ObtenerHistoriaClinicaPacienteAsync(1, solicitante, cts.Token));
    }
}

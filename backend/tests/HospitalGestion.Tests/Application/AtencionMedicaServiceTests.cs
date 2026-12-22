using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class AtencionMedicaServiceTests
{
    private static readonly DateTime AhoraBase = new(2026, 1, 5, 11, 0, 0, DateTimeKind.Utc);

    private static (AtencionMedicaService Servicio, InMemoryAtencionMedicaRepository Atenciones, InMemoryEntradaHistoriaClinicaRepository Historia, FakeRelojHospitalario Reloj)
        CrearServicio(
            AtencionMedica[]? atenciones = null,
            Turno[]? turnos = null,
            EntradaHistoriaClinica[]? entradas = null,
            Medico? medico = null,
            Paciente? paciente = null)
    {
        var reloj = new FakeRelojHospitalario(AhoraBase);
        medico ??= DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        paciente ??= DatosPrueba.Paciente(1, 20, DatosPrueba.RolPaciente());
        var turnosRepo = new InMemoryTurnoRepository(turnos ?? new[] { Turno(EstadoTurno.Atendido) });
        var atencionesRepo = new InMemoryAtencionMedicaRepository(atenciones ?? Array.Empty<AtencionMedica>());
        var historiaRepo = new InMemoryEntradaHistoriaClinicaRepository(entradas ?? Array.Empty<EntradaHistoriaClinica>());
        var servicio = new AtencionMedicaService(
            atencionesRepo,
            turnosRepo,
            new InMemoryMedicoRepository(medico),
            new InMemoryPacienteRepository(paciente),
            historiaRepo,
            reloj);
        return (servicio, atencionesRepo, historiaRepo, reloj);
    }

    private static Turno Turno(EstadoTurno estado, int id = 1, int medicoId = 1, int pacienteId = 1)
        => new()
        {
            Id = id,
            MedicoId = medicoId,
            PacienteId = pacienteId,
            EspecialidadId = 1,
            Estado = estado,
            FechaHoraInicio = AhoraBase.AddHours(1),
            FechaHoraFin = AhoraBase.AddHours(1).AddMinutes(30),
            Medico = DatosPrueba.Medico(medicoId, 10, DatosPrueba.RolMedico()),
            Paciente = DatosPrueba.Paciente(pacienteId, 20, DatosPrueba.RolPaciente()),
            Especialidad = DatosPrueba.Especialidad()
        };

    private static AtencionMedica Atencion(
        EstadoAtencion estado = EstadoAtencion.EnCurso,
        int id = 1,
        int turnoId = 1,
        int medicoId = 1,
        int pacienteId = 1)
        => new()
        {
            Id = id,
            TurnoId = turnoId,
            MedicoId = medicoId,
            PacienteId = pacienteId,
            Diagnostico = "Gripe",
            Estado = estado,
            FechaCreacion = AhoraBase,
            Medico = DatosPrueba.Medico(medicoId, 10, DatosPrueba.RolMedico()),
            Paciente = DatosPrueba.Paciente(pacienteId, 20, DatosPrueba.RolPaciente())
        };

    [Fact]
    public async Task CrearAsync_MedicoDuenoConTurnoAtendido_CreaAtencionEnCurso()
    {
        var (servicio, atenciones, _, reloj) = CrearServicio();

        var dto = await servicio.CrearAsync(new CrearAtencionMedicaRequestDto
        {
            TurnoId = 1,
            Diagnostico = " Gripe ",
            Tratamiento = " Reposo "
        }, DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(EstadoAtencion.EnCurso, dto.Estado);
        Assert.Equal("Gripe", dto.Diagnostico);
        Assert.Equal("Reposo", dto.Tratamiento);
        Assert.Equal(1, dto.MedicoId);
        Assert.Equal(1, dto.PacienteId);
        Assert.Equal(reloj.Ahora, dto.FechaCreacion);
        Assert.Single(await atenciones.ObtenerPorPacienteAsync(1));
    }

    [Fact]
    public async Task CrearAsync_Administrador_TambienPuedeCrearAtencion()
    {
        var (servicio, atenciones, _, _) = CrearServicio();

        var dto = await servicio.CrearAsync(new CrearAtencionMedicaRequestDto
        {
            TurnoId = 1,
            Diagnostico = "Control"
        }, DatosPrueba.Administrador());

        Assert.Equal("Control", dto.Diagnostico);
        Assert.Single(await atenciones.ObtenerPorPacienteAsync(1));
    }

    [Fact]
    public async Task CrearAsync_RolNoAutorizadoOAjeno_LanzaForbidden()
    {
        var (servicio, _, _, _) = CrearServicio();
        var request = new CrearAtencionMedicaRequestDto { TurnoId = 1, Diagnostico = "Gripe" };

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(request, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(request, DatosPrueba.MedicoSolicitante(99)));
    }

    [Fact]
    public async Task CrearAsync_ValidacionesDeEntradaYTurno_LanzanExcepciones()
    {
        var (servicio, _, _, _) = CrearServicio();

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CrearAsync(
            new CrearAtencionMedicaRequestDto { TurnoId = 1, Diagnostico = " " },
            DatosPrueba.MedicoSolicitante(10)));
        await Assert.ThrowsAsync<NotFoundException>(() => servicio.CrearAsync(
            new CrearAtencionMedicaRequestDto { TurnoId = 99, Diagnostico = "Gripe" },
            DatosPrueba.MedicoSolicitante(10)));

        var (servicioCancelado, _, _, _) = CrearServicio(turnos: new[] { Turno(EstadoTurno.Cancelado) });
        await Assert.ThrowsAsync<ValidationException>(() => servicioCancelado.CrearAsync(
            new CrearAtencionMedicaRequestDto { TurnoId = 1, Diagnostico = "Gripe" },
            DatosPrueba.MedicoSolicitante(10)));

        var (servicioAusente, _, _, _) = CrearServicio(turnos: new[] { Turno(EstadoTurno.Ausente) });
        await Assert.ThrowsAsync<ValidationException>(() => servicioAusente.CrearAsync(
            new CrearAtencionMedicaRequestDto { TurnoId = 1, Diagnostico = "Gripe" },
            DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task CrearAsync_AtencionDuplicadaParaTurno_LanzaConflict()
    {
        var existente = Atencion(id: 1, turnoId: 1);
        var (servicio, _, _, _) = CrearServicio(atenciones: new[] { existente });

        await Assert.ThrowsAsync<ConflictException>(() => servicio.CrearAsync(
            new CrearAtencionMedicaRequestDto { TurnoId = 1, Diagnostico = "Otra" },
            DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task CerrarAsync_MedicoDuenoConTurnoAtendido_CierraAtencion()
    {
        var atencion = Atencion();
        var (servicio, _, _, reloj) = CrearServicio(atenciones: new[] { atencion });

        var dto = await servicio.CerrarAsync(1, new CerrarAtencionMedicaRequestDto
        {
            ObservacionesCierre = " Evolución favorable "
        }, DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(EstadoAtencion.Cerrada, dto.Estado);
        Assert.Equal("Evolución favorable", dto.ObservacionesCierre);
        Assert.Equal(reloj.Ahora, dto.FechaCierre);
        Assert.Equal(reloj.Ahora, atencion.FechaCierre);
    }

    [Fact]
    public async Task CerrarAsync_RolOAjeno_LanzaForbidden()
    {
        var (servicio, _, _, _) = CrearServicio(atenciones: new[] { Atencion() });
        var request = new CerrarAtencionMedicaRequestDto();

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CerrarAsync(1, request, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CerrarAsync(1, request, DatosPrueba.MedicoSolicitante(99)));
    }

    [Fact]
    public async Task CerrarAsync_EstadosInvalidosOInexistente_LanzanExcepciones()
    {
        var (servicioCerrada, _, _, _) = CrearServicio(
            atenciones: new[] { Atencion(EstadoAtencion.Cerrada) });
        await Assert.ThrowsAsync<ValidationException>(() => servicioCerrada.CerrarAsync(
            1, new CerrarAtencionMedicaRequestDto(), DatosPrueba.Administrador()));

        var (servicioCancelada, _, _, _) = CrearServicio(
            atenciones: new[] { Atencion(EstadoAtencion.Cancelada) });
        await Assert.ThrowsAsync<ValidationException>(() => servicioCancelada.CerrarAsync(
            1, new CerrarAtencionMedicaRequestDto(), DatosPrueba.Administrador()));

        var (servicioTurnoNoAtendido, _, _, _) = CrearServicio(
            atenciones: new[] { Atencion() },
            turnos: new[] { Turno(EstadoTurno.Confirmado) });
        await Assert.ThrowsAsync<ValidationException>(() => servicioTurnoNoAtendido.CerrarAsync(
            1, new CerrarAtencionMedicaRequestDto(), DatosPrueba.MedicoSolicitante(10)));

        var (servicioInexistente, _, _, _) = CrearServicio();
        await Assert.ThrowsAsync<NotFoundException>(() => servicioInexistente.CerrarAsync(
            99, new CerrarAtencionMedicaRequestDto(), DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ObtenerPorIdAsync_ControlaRolYDueno()
    {
        var (servicio, _, _, _) = CrearServicio(atenciones: new[] { Atencion() });

        Assert.Equal(1, (await servicio.ObtenerPorIdAsync(1, DatosPrueba.Administrador())).Id);
        Assert.Equal(1, (await servicio.ObtenerPorIdAsync(1, DatosPrueba.MedicoSolicitante(10))).Id);
        Assert.Equal(1, (await servicio.ObtenerPorIdAsync(1, DatosPrueba.PacienteSolicitante(20))).Id);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorIdAsync(1, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorIdAsync(1, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ObtenerPorIdAsync(99, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ListadosPorPacienteYMedico_ControlanRolYDueno()
    {
        var (servicio, _, _, _) = CrearServicio(atenciones: new[] { Atencion() });

        Assert.Single(await servicio.ObtenerPorPacienteAsync(1, DatosPrueba.PacienteSolicitante(20)));
        Assert.Single(await servicio.ObtenerPorPacienteAsync(1, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorPacienteAsync(1, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorPacienteAsync(1, DatosPrueba.MedicoSolicitante(10)));

        Assert.Single(await servicio.ObtenerPorMedicoAsync(1, DatosPrueba.MedicoSolicitante(10)));
        Assert.Single(await servicio.ObtenerPorMedicoAsync(1, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorMedicoAsync(1, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorMedicoAsync(1, DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ObtenerHistoriaPorPacienteAsync_ControlaRolYDueno()
    {
        var entrada = new EntradaHistoriaClinica
        {
            Id = 1,
            AtencionMedicaId = 1,
            PacienteId = 1,
            Contenido = "Evolución",
            FechaCreacion = AhoraBase,
            UsuarioId = 10
        };
        var (servicio, _, _, _) = CrearServicio(entradas: new[] { entrada });

        Assert.Single(await servicio.ObtenerHistoriaPorPacienteAsync(1, DatosPrueba.PacienteSolicitante(20)));
        Assert.Single(await servicio.ObtenerHistoriaPorPacienteAsync(1, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaPorPacienteAsync(1, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaPorPacienteAsync(1, DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task ObtenerHistoriaPorAtencionAsync_HabilitaMedicoDuenoYPacienteDueno()
    {
        var entrada = new EntradaHistoriaClinica
        {
            Id = 1,
            AtencionMedicaId = 1,
            PacienteId = 1,
            Contenido = "Evolución",
            FechaCreacion = AhoraBase,
            UsuarioId = 10
        };
        var (servicio, _, _, _) = CrearServicio(
            atenciones: new[] { Atencion() },
            entradas: new[] { entrada });

        Assert.Single(await servicio.ObtenerHistoriaPorAtencionAsync(1, DatosPrueba.Administrador()));
        Assert.Single(await servicio.ObtenerHistoriaPorAtencionAsync(1, DatosPrueba.MedicoSolicitante(10)));
        Assert.Single(await servicio.ObtenerHistoriaPorAtencionAsync(1, DatosPrueba.PacienteSolicitante(20)));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaPorAtencionAsync(1, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerHistoriaPorAtencionAsync(1, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ObtenerHistoriaPorAtencionAsync(99, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task AgregarEntradaHistoriaAsync_MedicoDuenoEnAtencionEnCurso_AgregaEntrada()
    {
        var (servicio, _, historia, reloj) = CrearServicio(atenciones: new[] { Atencion() });

        var dto = await servicio.AgregarEntradaHistoriaAsync(new CrearEntradaHistoriaClinicaRequestDto
        {
            AtencionMedicaId = 1,
            Contenido = " Paciente estable "
        }, DatosPrueba.MedicoSolicitante(10));

        Assert.Equal("Paciente estable", dto.Contenido);
        Assert.Equal(1, dto.AtencionMedicaId);
        Assert.Equal(1, dto.PacienteId);
        Assert.Equal(10, dto.UsuarioId);
        Assert.Equal(reloj.Ahora, dto.FechaCreacion);
        Assert.Single(historia.Entradas);
    }

    [Fact]
    public async Task AgregarEntradaHistoriaAsync_ValidacionesDeRolContenidoYEstado_LanzanExcepciones()
    {
        var (servicio, _, _, _) = CrearServicio(atenciones: new[] { Atencion() });
        var request = new CrearEntradaHistoriaClinicaRequestDto
        {
            AtencionMedicaId = 1,
            Contenido = "Texto"
        };

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.AgregarEntradaHistoriaAsync(request, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.AgregarEntradaHistoriaAsync(request, DatosPrueba.MedicoSolicitante(99)));

        var vacio = new CrearEntradaHistoriaClinicaRequestDto { AtencionMedicaId = 1, Contenido = " " };
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.AgregarEntradaHistoriaAsync(vacio, DatosPrueba.MedicoSolicitante(10)));

        var (servicioCerrada, _, _, _) = CrearServicio(
            atenciones: new[] { Atencion(EstadoAtencion.Cerrada) });
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioCerrada.AgregarEntradaHistoriaAsync(request, DatosPrueba.MedicoSolicitante(10)));

        var (servicioCancelada, _, _, _) = CrearServicio(
            atenciones: new[] { Atencion(EstadoAtencion.Cancelada) });
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioCancelada.AgregarEntradaHistoriaAsync(request, DatosPrueba.MedicoSolicitante(10)));

        var (servicioInexistente, _, _, _) = CrearServicio();
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicioInexistente.AgregarEntradaHistoriaAsync(request, DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_TokenCancelado_PropagaOperationCanceledException()
    {
        var (servicio, _, _, _) = CrearServicio(atenciones: new[] { Atencion() });
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.ObtenerPorMedicoAsync(1, DatosPrueba.MedicoSolicitante(10), cts.Token));
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_PropagaElCancellationTokenALosRepositorios()
    {
        var medicoRepo = new InMemoryMedicoRepository(DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico()));
        var atencionesRepo = new InMemoryAtencionMedicaRepository(Atencion());
        var servicio = new AtencionMedicaService(
            atencionesRepo,
            new InMemoryTurnoRepository(Turno(EstadoTurno.Atendido)),
            medicoRepo,
            new InMemoryPacienteRepository(DatosPrueba.Paciente(1, 20, DatosPrueba.RolPaciente())),
            new InMemoryEntradaHistoriaClinicaRepository(),
            new FakeRelojHospitalario(AhoraBase));
        using var cts = new CancellationTokenSource();

        await servicio.ObtenerPorMedicoAsync(1, DatosPrueba.MedicoSolicitante(10), cts.Token);

        Assert.Equal(cts.Token, medicoRepo.UltimoToken);
        Assert.Equal(cts.Token, atencionesRepo.UltimoToken);
    }
}

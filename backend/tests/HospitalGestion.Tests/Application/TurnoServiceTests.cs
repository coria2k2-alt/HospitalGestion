using HospitalGestion.Application.DTOs.Turnos;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class TurnoServiceTests
{
    private static readonly DateOnly FechaBase = new(2026, 1, 5);
    private static readonly DateTime AhoraBase = new(2026, 1, 5, 11, 0, 0, DateTimeKind.Utc);

    private static (TurnoService Servicio, InMemoryTurnoRepository Turnos, FakeRelojHospitalario Reloj)
        CrearServicio(
            DateTime? ahoraUtc = null,
            Medico? medico = null,
            Paciente? paciente = null,
            Especialidad? especialidad = null,
            Turno[]? turnos = null,
            DisponibilidadHoraria[]? disponibilidades = null)
    {
        var ahora = ahoraUtc ?? AhoraBase;
        var reloj = new FakeRelojHospitalario(ahora);
        medico ??= DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        paciente ??= DatosPrueba.Paciente(1, 20, DatosPrueba.RolPaciente());
        especialidad ??= DatosPrueba.Especialidad(1, "Clínica Médica", 30);
        disponibilidades ??= new[]
        {
            new DisponibilidadHoraria
            {
                Id = 1,
                MedicoId = medico.Id,
                EspecialidadId = especialidad.Id,
                Dia = DiaSemana.Lunes,
                HoraInicio = new TimeOnly(9, 0),
                HoraFin = new TimeOnly(11, 0),
                Activa = true
            }
        };

        var turnosRepo = new InMemoryTurnoRepository(turnos ?? Array.Empty<Turno>());
        var servicio = new TurnoService(
            turnosRepo,
            new InMemoryDisponibilidadHorariaRepository(disponibilidades),
            new InMemoryEspecialidadRepository(especialidad),
            new InMemoryMedicoRepository(medico),
            new InMemoryPacienteRepository(paciente),
            reloj);
        return (servicio, turnosRepo, reloj);
    }

    private static Turno TurnoFuturo(
        int id = 1,
        int medicoId = 1,
        int pacienteId = 1,
        int especialidadId = 1,
        TimeOnly? inicioLocal = null,
        TimeOnly? finLocal = null,
        EstadoTurno estado = EstadoTurno.Reservado)
    {
        var reloj = new FakeRelojHospitalario(AhoraBase);
        var inicio = inicioLocal ?? new TimeOnly(10, 0);
        var fin = finLocal ?? inicio.AddMinutes(30);
        return new Turno
        {
            Id = id,
            MedicoId = medicoId,
            PacienteId = pacienteId,
            EspecialidadId = especialidadId,
            FechaHoraInicio = reloj.AUtc(FechaBase, inicio),
            FechaHoraFin = reloj.AUtc(FechaBase, fin),
            Estado = estado,
            Medico = DatosPrueba.Medico(medicoId, 10, DatosPrueba.RolMedico()),
            Paciente = DatosPrueba.Paciente(pacienteId, 20, DatosPrueba.RolPaciente()),
            Especialidad = DatosPrueba.Especialidad(especialidadId)
        };
    }

    private static CrearTurnoRequestDto CrearRequest(FakeRelojHospitalario reloj, TimeOnly? horaLocal = null)
        => new()
        {
            MedicoId = 1,
            EspecialidadId = 1,
            FechaHoraInicio = reloj.AUtc(FechaBase, horaLocal ?? new TimeOnly(10, 0)),
            MotivoConsulta = " Dolor de cabeza "
        };

    [Fact]
    public async Task CrearAsync_PacienteDuenoEnFranjaValida_ReservaTurno()
    {
        var (servicio, turnos, reloj) = CrearServicio();
        var request = CrearRequest(reloj);

        var dto = await servicio.CrearAsync(request, DatosPrueba.PacienteSolicitante(20));

        Assert.Equal(1, dto.Id);
        Assert.Equal(1, dto.MedicoId);
        Assert.Equal(1, dto.PacienteId);
        Assert.Equal(1, dto.EspecialidadId);
        Assert.Equal(request.FechaHoraInicio, dto.FechaHoraInicio);
        Assert.Equal(request.FechaHoraInicio.AddMinutes(30), dto.FechaHoraFin);
        Assert.Equal(EstadoTurno.Reservado, dto.Estado);
        Assert.Equal("Dolor de cabeza", dto.MotivoConsulta);
        Assert.Equal(reloj.Ahora, dto.FechaCreacion);

        var turno = Assert.Single(turnos.Turnos);
        Assert.Equal(EstadoTurno.Reservado, turno.Estado);
        Assert.Equal(request.FechaHoraInicio, turno.FechaHoraInicio);
    }

    [Fact]
    public async Task CrearAsync_PacienteParaOtroPacienteOMedico_LanzaForbidden()
    {
        var (servicio, _, reloj) = CrearServicio();
        var request = CrearRequest(reloj);
        request.PacienteId = 2;

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(request, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(CrearRequest(reloj), DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task CrearAsync_AdministradorRequierePacienteActivo()
    {
        var (servicio, _, reloj) = CrearServicio();

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(CrearRequest(reloj), DatosPrueba.Administrador()));

        var pacienteInactivo = DatosPrueba.Paciente(1, 20, DatosPrueba.RolPaciente(), EstadoUsuario.Inactivo);
        var (servicioInactivo, _, relojInactivo) = CrearServicio(paciente: pacienteInactivo);
        var request = CrearRequest(relojInactivo);
        request.PacienteId = 1;
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioInactivo.CrearAsync(request, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CrearAsync_AdministradorConPacienteValido_ReservaTurno()
    {
        var (servicio, turnos, reloj) = CrearServicio();
        var request = CrearRequest(reloj);
        request.PacienteId = 1;

        var dto = await servicio.CrearAsync(request, DatosPrueba.Administrador());

        Assert.Equal(1, dto.PacienteId);
        Assert.Single(turnos.Turnos);
    }

    [Fact]
    public async Task CrearAsync_TurnoEnPasado_FueraDeFranjaODesalineado_LanzaValidation()
    {
        var (servicio, _, reloj) = CrearServicio();

        var pasado = CrearRequest(reloj);
        pasado.FechaHoraInicio = reloj.Ahora.AddMinutes(-1);
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(pasado, DatosPrueba.PacienteSolicitante(20)));

        var fueraDeFranja = CrearRequest(reloj, new TimeOnly(11, 30));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(fueraDeFranja, DatosPrueba.PacienteSolicitante(20)));

        var desalineado = CrearRequest(reloj, new TimeOnly(10, 15));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(desalineado, DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task CrearAsync_MedicoInactivoOEspecialidadInactiva_LanzaValidation()
    {
        var medico = DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        medico.Usuario.Estado = EstadoUsuario.Inactivo;
        var (servicioMedico, _, reloj) = CrearServicio(medico: medico);
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioMedico.CrearAsync(CrearRequest(reloj), DatosPrueba.PacienteSolicitante(20)));

        var (servicioEspecialidad, _, relojEsp) = CrearServicio(
            especialidad: DatosPrueba.Especialidad(1, "Inactiva", 30, activa: false));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioEspecialidad.CrearAsync(CrearRequest(relojEsp), DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task CrearAsync_TurnoSuperpuesto_LanzaConflict()
    {
        var ocupado = TurnoFuturo(1, inicioLocal: new TimeOnly(10, 0), finLocal: new TimeOnly(10, 30));
        var (servicio, _, reloj) = CrearServicio(turnos: new[] { ocupado });

        await Assert.ThrowsAsync<ConflictException>(() =>
            servicio.CrearAsync(CrearRequest(reloj, new TimeOnly(10, 0)), DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task CrearAsync_TurnoAdyacenteAOtro_SePermite()
    {
        var ocupado = TurnoFuturo(1, inicioLocal: new TimeOnly(9, 0), finLocal: new TimeOnly(9, 30));
        var (servicio, turnos, reloj) = CrearServicio(turnos: new[] { ocupado });

        var dto = await servicio.CrearAsync(
            CrearRequest(reloj, new TimeOnly(9, 30)),
            DatosPrueba.PacienteSolicitante(20));

        Assert.Equal(2, dto.Id);
        Assert.Equal(2, turnos.Turnos.Count);
    }

    [Fact]
    public async Task ObtenerPorIdAsync_ControlaRolYDueno()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        Assert.Equal(1, (await servicio.ObtenerPorIdAsync(1, DatosPrueba.PacienteSolicitante(20))).Id);
        Assert.Equal(1, (await servicio.ObtenerPorIdAsync(1, DatosPrueba.MedicoSolicitante(10))).Id);
        Assert.Equal(1, (await servicio.ObtenerPorIdAsync(1, DatosPrueba.Administrador(1))).Id);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorIdAsync(1, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorIdAsync(1, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicio.ObtenerPorIdAsync(99, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ObtenerPorPacienteAsync_ControlaRolYDueno()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        Assert.Single(await servicio.ObtenerPorPacienteAsync(1, DatosPrueba.PacienteSolicitante(20)));
        Assert.Single(await servicio.ObtenerPorPacienteAsync(1, DatosPrueba.Administrador()));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorPacienteAsync(1, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorPacienteAsync(1, DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_ControlaRolDuenoYRango()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        Assert.Single(await servicio.ObtenerPorMedicoAsync(1, null, null, DatosPrueba.MedicoSolicitante(10)));
        Assert.Single(await servicio.ObtenerPorMedicoAsync(1, null, null, DatosPrueba.Administrador()));

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorMedicoAsync(1, null, null, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.ObtenerPorMedicoAsync(1, null, null, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerPorMedicoAsync(1,
                new DateTime(2026, 1, 6, 0, 0, 0, DateTimeKind.Utc),
                new DateTime(2026, 1, 5, 0, 0, 0, DateTimeKind.Utc),
                DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ObtenerDisponiblesAsync_GeneraFranjasActivasFuturasYExcluyeOcupadas()
    {
        var (servicio, _, reloj) = CrearServicio();

        var disponibles = await servicio.ObtenerDisponiblesAsync(1, 1, FechaBase);
        var inicios = disponibles.Select(d => d.FechaHoraInicio).ToList();

        Assert.Equal(4, disponibles.Count);
        Assert.Equal(reloj.AUtc(FechaBase, new TimeOnly(9, 0)), inicios[0]);
        Assert.Equal(reloj.AUtc(FechaBase, new TimeOnly(10, 30)), inicios[3]);
        Assert.True(inicios.SequenceEqual(inicios.OrderBy(i => i)));

        var ocupado = TurnoFuturo(1, inicioLocal: new TimeOnly(10, 0), finLocal: new TimeOnly(10, 30));
        var (servicioOcupado, _, _) = CrearServicio(turnos: new[] { ocupado });
        var conOcupado = await servicioOcupado.ObtenerDisponiblesAsync(1, 1, FechaBase);
        Assert.Equal(3, conOcupado.Count);
        Assert.DoesNotContain(conOcupado, d => d.FechaHoraInicio == reloj.AUtc(FechaBase, new TimeOnly(10, 0)));
    }

    [Fact]
    public async Task ObtenerDisponiblesAsync_SinFranjasDevuelveVacioYValidaMedicoEspecialidad()
    {
        var (servicio, _, _) = CrearServicio(disponibilidades: Array.Empty<DisponibilidadHoraria>());
        Assert.Empty(await servicio.ObtenerDisponiblesAsync(1, 1, FechaBase));

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.ObtenerDisponiblesAsync(99, 1, FechaBase));

        var (servicioInactiva, _, _) = CrearServicio(
            especialidad: DatosPrueba.Especialidad(1, "Inactiva", 30, activa: false));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioInactiva.ObtenerDisponiblesAsync(1, 1, FechaBase));
    }

    [Fact]
    public async Task CambiarEstadoAsync_RespetaTransicionesPermisosYEnum()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        var confirmado = await servicio.CambiarEstadoAsync(
            1,
            new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Confirmado, Observaciones = " Llegó " },
            DatosPrueba.MedicoSolicitante(10));
        Assert.Equal(EstadoTurno.Confirmado, confirmado.Estado);
        Assert.Equal("Llegó", confirmado.Observaciones);

        var atendido = await servicio.CambiarEstadoAsync(
            1,
            new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Atendido },
            DatosPrueba.Administrador());
        Assert.Equal(EstadoTurno.Atendido, atendido.Estado);

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(
            1, new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Reservado }, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(
            1, new ActualizarEstadoTurnoRequestDto { Estado = (EstadoTurno)99 }, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ForbiddenException>(() => servicio.CambiarEstadoAsync(
            1, new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Confirmado }, DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() => servicio.CambiarEstadoAsync(
            1, new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Confirmado }, DatosPrueba.MedicoSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() => servicio.CambiarEstadoAsync(
            99, new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Confirmado }, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CambiarEstadoAsync_NoPermiteCancelarPorEstadoNiTransicionesInvalidas()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(
            1, new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Cancelado }, DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(
            1, new ActualizarEstadoTurnoRequestDto { Estado = EstadoTurno.Atendido }, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ObtenerPorMedicoAsync_TokenCancelado_PropagaOperationCanceledException()
    {
        var (servicio, _, _) = CrearServicio();
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.ObtenerPorMedicoAsync(
                1,
                null,
                null,
                DatosPrueba.MedicoSolicitante(10),
                cts.Token));
    }

    [Fact]
    public async Task CancelarAsync_DuenoDeTurnoFuturo_CancelaYGuardaMotivo()
    {
        var turno = TurnoFuturo();
        var (servicio, _, reloj) = CrearServicio(turnos: new[] { turno });

        var dto = await servicio.CancelarAsync(
            1,
            new CancelarTurnoRequestDto { Motivo = " Aviso con antelación " },
            DatosPrueba.PacienteSolicitante(20));

        Assert.Equal(EstadoTurno.Cancelado, dto.Estado);
        Assert.Equal("Aviso con antelación", dto.MotivoCancelacion);
        Assert.Equal(EstadoTurno.Cancelado, turno.Estado);
        Assert.Equal(reloj.Ahora, turno.FechaActualizacion);
    }

    [Fact]
    public async Task CancelarAsync_TurnoFinalizadoOIniciado_LanzaValidation()
    {
        var finalizado = TurnoFuturo(estado: EstadoTurno.Atendido);
        var (servicioFinalizado, _, _) = CrearServicio(turnos: new[] { finalizado });
        await Assert.ThrowsAsync<ValidationException>(() => servicioFinalizado.CancelarAsync(
            1, new CancelarTurnoRequestDto(), DatosPrueba.Administrador()));

        var iniciado = TurnoFuturo(inicioLocal: new TimeOnly(8, 0), finLocal: new TimeOnly(8, 30));
        var (servicioIniciado, _, _) = CrearServicio(turnos: new[] { iniciado });
        await Assert.ThrowsAsync<ValidationException>(() => servicioIniciado.CancelarAsync(
            1, new CancelarTurnoRequestDto(), DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CancelarAsync_AjenoOInexistente_LanzaExcepciones()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        await Assert.ThrowsAsync<ForbiddenException>(() => servicio.CancelarAsync(
            1, new CancelarTurnoRequestDto(), DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() => servicio.CancelarAsync(
            99, new CancelarTurnoRequestDto(), DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ReprogramarAsync_TurnoFuturoValido_ActualizaHorario()
    {
        var turno = TurnoFuturo(inicioLocal: new TimeOnly(9, 0), finLocal: new TimeOnly(9, 30));
        var (servicio, _, reloj) = CrearServicio(turnos: new[] { turno });

        var dto = await servicio.ReprogramarAsync(
            1,
            new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = reloj.AUtc(FechaBase, new TimeOnly(10, 0)) },
            DatosPrueba.PacienteSolicitante(20));

        var esperadoInicio = reloj.AUtc(FechaBase, new TimeOnly(10, 0));
        Assert.Equal(esperadoInicio, dto.FechaHoraInicio);
        Assert.Equal(esperadoInicio.AddMinutes(30), dto.FechaHoraFin);
        Assert.Equal(reloj.Ahora, turno.FechaActualizacion);
    }

    [Fact]
    public async Task ReprogramarAsync_EstadoNoReprogramableOTurnoIniciado_LanzaValidation()
    {
        var atendido = TurnoFuturo(estado: EstadoTurno.Atendido);
        var (servicioAtendido, _, reloj) = CrearServicio(turnos: new[] { atendido });
        await Assert.ThrowsAsync<ValidationException>(() => servicioAtendido.ReprogramarAsync(
            1,
            new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = reloj.AUtc(FechaBase, new TimeOnly(10, 0)) },
            DatosPrueba.Administrador()));

        var iniciado = TurnoFuturo(inicioLocal: new TimeOnly(8, 0), finLocal: new TimeOnly(8, 30));
        var (servicioIniciado, _, relojIniciado) = CrearServicio(turnos: new[] { iniciado });
        await Assert.ThrowsAsync<ValidationException>(() => servicioIniciado.ReprogramarAsync(
            1,
            new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = relojIniciado.AUtc(FechaBase, new TimeOnly(10, 0)) },
            DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ReprogramarAsync_NuevaFechaPasadaOSolapadaOFueraDeFranja_LanzaExcepciones()
    {
        var turno = TurnoFuturo(inicioLocal: new TimeOnly(9, 0), finLocal: new TimeOnly(9, 30));
        var otro = TurnoFuturo(2, inicioLocal: new TimeOnly(10, 0), finLocal: new TimeOnly(10, 30));
        var (servicio, _, reloj) = CrearServicio(turnos: new[] { turno, otro });

        await Assert.ThrowsAsync<ValidationException>(() => servicio.ReprogramarAsync(
            1,
            new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = reloj.Ahora.AddMinutes(-1) },
            DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ConflictException>(() => servicio.ReprogramarAsync(
            1,
            new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = reloj.AUtc(FechaBase, new TimeOnly(10, 0)) },
            DatosPrueba.Administrador()));
        await Assert.ThrowsAsync<ValidationException>(() => servicio.ReprogramarAsync(
            1,
            new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = reloj.AUtc(FechaBase, new TimeOnly(11, 30)) },
            DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task ReprogramarAsync_AjenoOInexistente_LanzaExcepciones()
    {
        var turno = TurnoFuturo(inicioLocal: new TimeOnly(9, 0), finLocal: new TimeOnly(9, 30));
        var (servicio, _, reloj) = CrearServicio(turnos: new[] { turno });
        var nuevaFecha = reloj.AUtc(FechaBase, new TimeOnly(10, 0));

        await Assert.ThrowsAsync<ForbiddenException>(() => servicio.ReprogramarAsync(
            1, new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = nuevaFecha }, DatosPrueba.PacienteSolicitante(99)));
        await Assert.ThrowsAsync<NotFoundException>(() => servicio.ReprogramarAsync(
            99, new ReprogramarTurnoRequestDto { NuevaFechaHoraInicio = nuevaFecha }, DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CrearAsync_IdsInvalidosOMotivoExcesivo_LanzaValidation()
    {
        var (servicio, _, reloj) = CrearServicio();

        var medicoInvalido = CrearRequest(reloj);
        medicoInvalido.MedicoId = 0;
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(medicoInvalido, DatosPrueba.PacienteSolicitante(20)));

        var especialidadInvalida = CrearRequest(reloj);
        especialidadInvalida.EspecialidadId = -1;
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(especialidadInvalida, DatosPrueba.PacienteSolicitante(20)));

        var pacienteInvalido = CrearRequest(reloj);
        pacienteInvalido.PacienteId = 0;
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(pacienteInvalido, DatosPrueba.Administrador()));

        var motivoExcesivo = CrearRequest(reloj);
        motivoExcesivo.MotivoConsulta = new string('a', 501);
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(motivoExcesivo, DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ObtenerDisponiblesAsync_MedicoInactivoYIdsInvalidos_LanzaValidation()
    {
        var medico = DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        medico.Usuario.Estado = EstadoUsuario.Inactivo;
        var (servicioInactivo, _, _) = CrearServicio(medico: medico);

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioInactivo.ObtenerDisponiblesAsync(1, 1, FechaBase));

        var (servicio, _, _) = CrearServicio();
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerDisponiblesAsync(0, 1, FechaBase));
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ObtenerDisponiblesAsync(1, 0, FechaBase));
    }

    [Fact]
    public async Task CancelarAsync_AdministradorYMedicoAsignado_Cancelan()
    {
        var turnoAdmin = TurnoFuturo();
        var (servicioAdmin, _, _) = CrearServicio(turnos: new[] { turnoAdmin });

        var dtoAdmin = await servicioAdmin.CancelarAsync(
            1, new CancelarTurnoRequestDto(), DatosPrueba.Administrador());
        Assert.Equal(EstadoTurno.Cancelado, dtoAdmin.Estado);

        var turnoMedico = TurnoFuturo();
        var (servicioMedico, _, _) = CrearServicio(turnos: new[] { turnoMedico });

        var dtoMedico = await servicioMedico.CancelarAsync(
            1, new CancelarTurnoRequestDto { Motivo = "  Reprogramación  " }, DatosPrueba.MedicoSolicitante(10));
        Assert.Equal(EstadoTurno.Cancelado, dtoMedico.Estado);
        Assert.Equal("Reprogramación", dtoMedico.MotivoCancelacion);
    }

    [Fact]
    public async Task CancelarAsync_MedicoAjeno_LanzaForbidden()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CancelarAsync(1, new CancelarTurnoRequestDto(), DatosPrueba.MedicoSolicitante(99)));
    }

    [Fact]
    public async Task CancelarAsync_TurnoYaCanceladoOAusente_LanzaValidation()
    {
        var cancelado = TurnoFuturo(estado: EstadoTurno.Cancelado);
        var (servicioCancelado, _, _) = CrearServicio(turnos: new[] { cancelado });
        var exCancelado = await Assert.ThrowsAsync<ValidationException>(() =>
            servicioCancelado.CancelarAsync(1, new CancelarTurnoRequestDto(), DatosPrueba.Administrador()));
        Assert.Contains("ya está cancelado", exCancelado.Message);

        var ausente = TurnoFuturo(estado: EstadoTurno.Ausente);
        var (servicioAusente, _, _) = CrearServicio(turnos: new[] { ausente });
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioAusente.CancelarAsync(1, new CancelarTurnoRequestDto(), DatosPrueba.Administrador()));
    }

    [Fact]
    public async Task CancelarAsync_MotivoExcesivo_LanzaValidation()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CancelarAsync(
            1,
            new CancelarTurnoRequestDto { Motivo = new string('m', 501) },
            DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task CambiarEstadoAsync_ObservacionesExcesivas_LanzaValidation()
    {
        var turno = TurnoFuturo();
        var (servicio, _, _) = CrearServicio(turnos: new[] { turno });

        await Assert.ThrowsAsync<ValidationException>(() => servicio.CambiarEstadoAsync(
            1,
            new ActualizarEstadoTurnoRequestDto
            {
                Estado = EstadoTurno.Confirmado,
                Observaciones = new string('o', 1001)
            },
            DatosPrueba.MedicoSolicitante(10)));
    }
}

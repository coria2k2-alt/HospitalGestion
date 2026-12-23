using HospitalGestion.Application.DTOs.Recetas;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class RecetaMedicaServiceTests
{
    private static readonly DateTime AhoraBase = new(2026, 1, 5, 11, 0, 0, DateTimeKind.Utc);

    private static (RecetaMedicaService Servicio, InMemoryRecetaMedicaRepository Recetas)
        CrearServicio(
            AtencionMedica[]? atenciones = null,
            RecetaMedica[]? recetas = null)
    {
        var medico = DatosPrueba.Medico(1, 10, DatosPrueba.RolMedico());
        var paciente = DatosPrueba.Paciente(1, 20, DatosPrueba.RolPaciente());
        var atencionesRepo = new InMemoryAtencionMedicaRepository(atenciones ?? new[] { Atencion() });
        var recetasRepo = new InMemoryRecetaMedicaRepository(recetas ?? Array.Empty<RecetaMedica>());
        var servicio = new RecetaMedicaService(
            recetasRepo,
            atencionesRepo,
            new InMemoryMedicoRepository(medico),
            new InMemoryPacienteRepository(paciente));
        return (servicio, recetasRepo);
    }

    private static AtencionMedica Atencion(
        EstadoAtencion estado = EstadoAtencion.EnCurso,
        int id = 1,
        int medicoId = 1,
        int pacienteId = 1)
        => new()
        {
            Id = id,
            TurnoId = 1,
            MedicoId = medicoId,
            PacienteId = pacienteId,
            Diagnostico = "Gripe",
            Estado = estado,
            FechaCreacion = AhoraBase,
            Medico = DatosPrueba.Medico(medicoId, 10, DatosPrueba.RolMedico()),
            Paciente = DatosPrueba.Paciente(pacienteId, 20, DatosPrueba.RolPaciente())
        };

    private static RecetaMedica Receta(int id = 1, int atencionId = 1, int medicoId = 1, int pacienteId = 1)
        => new()
        {
            Id = id,
            AtencionMedicaId = atencionId,
            MedicoId = medicoId,
            PacienteId = pacienteId,
            FechaEmision = AhoraBase,
            IndicacionesGenerales = "Con agua",
            Medico = DatosPrueba.Medico(medicoId, 10, DatosPrueba.RolMedico()),
            Paciente = DatosPrueba.Paciente(pacienteId, 20, DatosPrueba.RolPaciente()),
            Items = new List<ItemReceta>
            {
                new()
                {
                    Id = 1,
                    RecetaMedicaId = id,
                    Medicamento = "Ibuprofeno",
                    Dosis = "400mg",
                    Frecuencia = "cada 8hs",
                    Duracion = "5 días",
                    Indicaciones = "Después de comer"
                }
            }
        };

    private static CrearRecetaMedicaRequestDto CrearRequest() => new()
    {
        AtencionMedicaId = 1,
        IndicacionesGenerales = " Tomar con agua ",
        Items = new List<CrearItemRecetaRequestDto>
        {
            new()
            {
                Medicamento = " Ibuprofeno ",
                Dosis = " 400mg ",
                Frecuencia = " cada 8hs ",
                Duracion = " 5 días ",
                Indicaciones = " Después de comer "
            }
        }
    };

    [Fact]
    public async Task CrearAsync_MedicoDuenoConItemsValidos_EmiteReceta()
    {
        var (servicio, recetas) = CrearServicio();

        var dto = await servicio.CrearAsync(CrearRequest(), DatosPrueba.MedicoSolicitante(10));

        Assert.Equal(1, dto.AtencionMedicaId);
        Assert.Equal(1, dto.MedicoId);
        Assert.Equal("Dr Médico1", dto.MedicoNombreCompleto);
        Assert.Equal(1, dto.PacienteId);
        Assert.Equal("Paciente Apellido1", dto.PacienteNombreCompleto);
        Assert.Equal("Tomar con agua", dto.IndicacionesGenerales);
        Assert.NotEqual(default, dto.FechaEmision);
        var item = Assert.Single(dto.Items);
        Assert.Equal("Ibuprofeno", item.Medicamento);
        Assert.Equal("400mg", item.Dosis);
        Assert.Equal("cada 8hs", item.Frecuencia);
        Assert.Equal("5 días", item.Duracion);
        Assert.Equal("Después de comer", item.Indicaciones);
        Assert.Single(recetas.Recetas);
    }

    [Fact]
    public async Task CrearAsync_Administrador_TambienPuedeEmitirReceta()
    {
        var (servicio, recetas) = CrearServicio();

        var dto = await servicio.CrearAsync(CrearRequest(), DatosPrueba.Administrador());

        Assert.Equal(1, dto.Id);
        Assert.Single(recetas.Recetas);
    }

    [Fact]
    public async Task CrearAsync_RolNoAutorizadoOAjeno_LanzaForbidden()
    {
        var (servicio, _) = CrearServicio();

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(CrearRequest(), DatosPrueba.PacienteSolicitante(20)));
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.CrearAsync(CrearRequest(), DatosPrueba.MedicoSolicitante(99)));
    }

    [Fact]
    public async Task CrearAsync_SinItemsOMedicamentoVacio_LanzaValidation()
    {
        var (servicio, _) = CrearServicio();

        var sinItems = CrearRequest();
        sinItems.Items = new List<CrearItemRecetaRequestDto>();
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(sinItems, DatosPrueba.MedicoSolicitante(10)));

        var medicamentoVacio = CrearRequest();
        medicamentoVacio.Items = new List<CrearItemRecetaRequestDto>
        {
            new() { Medicamento = " " }
        };
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.CrearAsync(medicamentoVacio, DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task CrearAsync_AtencionInexistenteOCancelada_LanzaExcepciones()
    {
        var (servicioInexistente, _) = CrearServicio(atenciones: Array.Empty<AtencionMedica>());
        await Assert.ThrowsAsync<NotFoundException>(() =>
            servicioInexistente.CrearAsync(CrearRequest(), DatosPrueba.MedicoSolicitante(10)));

        var (servicioCancelada, _) = CrearServicio(
            atenciones: new[] { Atencion(EstadoAtencion.Cancelada) });
        await Assert.ThrowsAsync<ValidationException>(() =>
            servicioCancelada.CrearAsync(CrearRequest(), DatosPrueba.MedicoSolicitante(10)));
    }

    [Fact]
    public async Task ObtenerPorIdAsync_ControlaRolYDueno()
    {
        var (servicio, _) = CrearServicio(recetas: new[] { Receta() });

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
        var (servicio, _) = CrearServicio(recetas: new[] { Receta() });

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
    public async Task ObtenerPorMedicoAsync_TokenCancelado_PropagaOperationCanceledException()
    {
        var (servicio, _) = CrearServicio(recetas: new[] { Receta() });
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.ObtenerPorMedicoAsync(1, DatosPrueba.MedicoSolicitante(10), cts.Token));
    }
}

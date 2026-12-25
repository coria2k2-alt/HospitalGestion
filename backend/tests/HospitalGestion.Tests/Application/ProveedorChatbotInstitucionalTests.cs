using HospitalGestion.Application.Services;

namespace HospitalGestion.Tests.Application;

public class ProveedorChatbotInstitucionalTests
{
    private static async Task<HospitalGestion.Application.DTOs.Chatbot.RespuestaChatbotDto> ConsultarAsync(
        string mensaje,
        bool esPaciente = true)
    {
        var proveedor = new ProveedorChatbotInstitucional();
        return await proveedor.ConsultarAsync(mensaje, esPaciente);
    }

    [Fact]
    public async Task ConsultarAsync_PacientePreguntaTurno_OfreceRutaDeTurnos()
    {
        var respuesta = await ConsultarAsync("Quiero sacar un turno");

        Assert.Contains("guía para pacientes", respuesta.Texto);
        Assert.NotNull(respuesta.Accion);
        Assert.Equal("ruta", respuesta.Accion!.Tipo);
        Assert.Equal("/paciente/turnos/nuevo", respuesta.Accion.To);
        Assert.Equal("Sacar turno", respuesta.Accion.Etiqueta);
    }

    [Fact]
    public async Task ConsultarAsync_NoPacientePreguntaTurno_NoOfreceRutaDePaciente()
    {
        var respuesta = await ConsultarAsync("Cómo reservo un turno", esPaciente: false);

        Assert.Contains("guía para pacientes", respuesta.Texto);
        Assert.Null(respuesta.Accion);
    }

    [Fact]
    public async Task ConsultarAsync_Urgencia_InformaGuardiaYContacto()
    {
        var respuesta = await ConsultarAsync("Tengo una urgencia");

        Assert.Contains("guardia", respuesta.Texto);
        Assert.Contains("5555-0100", respuesta.Texto);
    }

    [Fact]
    public async Task ConsultarAsync_EspecialidadesConAcentosYMayusculas_OfreceRutaEspecialidades()
    {
        var respuesta = await ConsultarAsync("Quiero ver ESPECIALIDADES médicas");

        Assert.NotNull(respuesta.Accion);
        Assert.Equal("/especialidades", respuesta.Accion!.To);
        Assert.Equal("Ver especialidades", respuesta.Accion.Etiqueta);
    }

    [Fact]
    public async Task ConsultarAsync_Contacto_DevuelveDatosInstitucionales()
    {
        var respuesta = await ConsultarAsync("Necesito el teléfono de contacto");

        Assert.Contains("contacto@hospitalgeneral.gob.ar", respuesta.Texto);
        Assert.Contains("5555-0100", respuesta.Texto);
        Assert.NotNull(respuesta.Accion);
        Assert.Equal("whatsapp", respuesta.Accion!.Tipo);
    }

    [Fact]
    public async Task ConsultarAsync_ConsultaSinCoincidencia_DevuelveFallback()
    {
        var respuesta = await ConsultarAsync("¿Qué día es hoy?");

        Assert.Contains("No tengo información", respuesta.Texto);
        Assert.Equal(5, respuesta.Sugerencias.Count);
    }

    [Fact]
    public async Task ConsultarAsync_MensajeVacio_DevuelveBienvenida()
    {
        var respuesta = await ConsultarAsync("   ");

        Assert.Contains("asistente virtual", respuesta.Texto);
        Assert.Equal(5, respuesta.Sugerencias.Count);
    }

    [Fact]
    public async Task ConsultarAsync_TokenCancelado_PropagaCancelacion()
    {
        var proveedor = new ProveedorChatbotInstitucional();
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            proveedor.ConsultarAsync("Hola", true, cts.Token));
    }
}

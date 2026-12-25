using HospitalGestion.Application.DTOs.Chatbot;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class ChatbotServiceTests
{
    private static (ChatbotService Servicio, FakeProveedorChatbot Proveedor) CrearServicio(
        RespuestaChatbotDto? respuesta = null)
    {
        var proveedor = new FakeProveedorChatbot
        {
            Respuesta = (_, _, _) => Task.FromResult(respuesta ?? new RespuestaChatbotDto
            {
                Texto = "Respuesta institucional",
                Sugerencias = new[] { "Turnos" }
            })
        };

        return (new ChatbotService(proveedor), proveedor);
    }

    [Fact]
    public async Task ResponderAsync_MensajeValido_RecortaYDelegaAlProveedor()
    {
        var (servicio, proveedor) = CrearServicio();
        var request = new ConsultaChatbotRequestDto { Mensaje = "  Cómo sacar un turno  " };

        var resultado = await servicio.ResponderAsync(
            request,
            DatosPrueba.PacienteSolicitante(20));

        Assert.Equal("Cómo sacar un turno", proveedor.UltimoMensaje);
        Assert.True(proveedor.UltimoEsPaciente);
        Assert.Equal("Respuesta institucional", resultado.Texto);
        Assert.Equal(new[] { "Turnos" }, resultado.Sugerencias);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public async Task ResponderAsync_MensajeVacio_LanzaValidationSinLlamarAlProveedor(string mensaje)
    {
        var (servicio, proveedor) = CrearServicio();
        var request = new ConsultaChatbotRequestDto { Mensaje = mensaje };

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ResponderAsync(request, DatosPrueba.PacienteSolicitante(20)));

        Assert.Equal(0, proveedor.Llamadas);
    }

    [Fact]
    public async Task ResponderAsync_MensajeMayorA300Caracteres_LanzaValidation()
    {
        var (servicio, proveedor) = CrearServicio();
        var request = new ConsultaChatbotRequestDto { Mensaje = new string('a', 301) };

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.ResponderAsync(request, DatosPrueba.PacienteSolicitante(20)));

        Assert.Equal(0, proveedor.Llamadas);
    }

    [Fact]
    public async Task ResponderAsync_RequestNulo_LanzaArgumentNull()
    {
        var (servicio, _) = CrearServicio();

        await Assert.ThrowsAsync<ArgumentNullException>(() =>
            servicio.ResponderAsync(null!, DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ResponderAsync_SolicitanteNulo_LanzaArgumentNull()
    {
        var (servicio, _) = CrearServicio();

        await Assert.ThrowsAsync<ArgumentNullException>(() =>
            servicio.ResponderAsync(new ConsultaChatbotRequestDto { Mensaje = "Hola" }, null!));
    }

    [Fact]
    public async Task ResponderAsync_CanceladoAntesDeLlamar_PropagaCancelacionSinDelegar()
    {
        var (servicio, proveedor) = CrearServicio();
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            servicio.ResponderAsync(
                new ConsultaChatbotRequestDto { Mensaje = "Hola" },
                DatosPrueba.PacienteSolicitante(20),
                cts.Token));

        Assert.Equal(0, proveedor.Llamadas);
    }

    [Fact]
    public async Task ResponderAsync_TokenSePropagaAlProveedor()
    {
        var (servicio, proveedor) = CrearServicio();
        using var cts = new CancellationTokenSource();

        await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.PacienteSolicitante(20),
            cts.Token);

        Assert.Equal(cts.Token, proveedor.UltimoToken);
    }

    [Fact]
    public async Task ResponderAsync_ProveedorCancelaPorTimeout_PropagaOperationCanceled()
    {
        var (servicio, proveedor) = CrearServicio();
        proveedor.Excepcion = new OperationCanceledException();

        await Assert.ThrowsAsync<OperationCanceledException>(() =>
            servicio.ResponderAsync(
                new ConsultaChatbotRequestDto { Mensaje = "Hola" },
                DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ResponderAsync_ProveedorNoDisponible_PropagaChatbotNoDisponible()
    {
        var (servicio, proveedor) = CrearServicio();
        proveedor.Excepcion = new ChatbotNoDisponibleException("No disponible.");

        await Assert.ThrowsAsync<ChatbotNoDisponibleException>(() =>
            servicio.ResponderAsync(
                new ConsultaChatbotRequestDto { Mensaje = "Hola" },
                DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ResponderAsync_RespuestaVacia_LanzaChatbotNoDisponible()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto { Texto = "   " });

        await Assert.ThrowsAsync<ChatbotNoDisponibleException>(() =>
            servicio.ResponderAsync(
                new ConsultaChatbotRequestDto { Mensaje = "Hola" },
                DatosPrueba.PacienteSolicitante(20)));
    }

    [Fact]
    public async Task ResponderAsync_RespuestaLarga_RecortaTextoYSugerencias()
    {
        var respuesta = new RespuestaChatbotDto
        {
            Texto = new string('t', 2100),
            Sugerencias = new[]
            {
                " Uno ", "uno", "  ", "Dos", "Tres", "Cuatro", "Cinco", "Seis",
                new string('x', 100)
            }
        };
        var (servicio, _) = CrearServicio(respuesta);

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.PacienteSolicitante(20));

        Assert.Equal(2000, resultado.Texto.Length);
        Assert.Equal(new[] { "Uno", "Dos", "Tres", "Cuatro", "Cinco" }, resultado.Sugerencias);
    }

    [Fact]
    public async Task ResponderAsync_AccionRutaPaciente_SeMantieneParaPaciente()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto
        {
            Texto = "Respuesta",
            Accion = new AccionChatbotDto
            {
                Tipo = " RUTA ",
                To = " /paciente/turnos/nuevo ",
                Etiqueta = " Sacar turno "
            }
        });

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.PacienteSolicitante(20));

        Assert.NotNull(resultado.Accion);
        Assert.Equal("ruta", resultado.Accion!.Tipo);
        Assert.Equal("/paciente/turnos/nuevo", resultado.Accion.To);
        Assert.Equal("Sacar turno", resultado.Accion.Etiqueta);
    }

    [Fact]
    public async Task ResponderAsync_AccionRutaPaciente_SeDescartaParaNoPaciente()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto
        {
            Texto = "Respuesta",
            Accion = new AccionChatbotDto
            {
                Tipo = "ruta",
                To = "/paciente/turnos/nuevo",
                Etiqueta = "Sacar turno"
            }
        });

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.MedicoSolicitante(10));

        Assert.Null(resultado.Accion);
    }

    [Fact]
    public async Task ResponderAsync_AccionRutaEspecialidades_SeMantieneParaCualquierRol()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto
        {
            Texto = "Respuesta",
            Accion = new AccionChatbotDto
            {
                Tipo = "ruta",
                To = "/especialidades",
                Etiqueta = "Ver especialidades"
            }
        });

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.Administrador());

        Assert.NotNull(resultado.Accion);
        Assert.Equal("/especialidades", resultado.Accion!.To);
        Assert.Equal("Ver especialidades", resultado.Accion.Etiqueta);
    }

    [Fact]
    public async Task ResponderAsync_AccionRutaDesconocida_SeDescarta()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto
        {
            Texto = "Respuesta",
            Accion = new AccionChatbotDto
            {
                Tipo = "ruta",
                To = "https://sitio-externo.example",
                Etiqueta = "Ir"
            }
        });

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.PacienteSolicitante(20));

        Assert.Null(resultado.Accion);
    }

    [Fact]
    public async Task ResponderAsync_AccionWhatsapp_SeNormaliza()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto
        {
            Texto = "Respuesta",
            Accion = new AccionChatbotDto
            {
                Tipo = " WhatsApp ",
                To = "https://wa.me/123",
                Etiqueta = "Abrir"
            }
        });

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.PacienteSolicitante(20));

        Assert.NotNull(resultado.Accion);
        Assert.Equal("whatsapp", resultado.Accion!.Tipo);
        Assert.Null(resultado.Accion.To);
        Assert.Null(resultado.Accion.Etiqueta);
    }

    [Fact]
    public async Task ResponderAsync_AccionRutaSinEtiqueta_UsaEtiquetaPorDefecto()
    {
        var (servicio, _) = CrearServicio(new RespuestaChatbotDto
        {
            Texto = "Respuesta",
            Accion = new AccionChatbotDto
            {
                Tipo = "ruta",
                To = "/especialidades",
                Etiqueta = " "
            }
        });

        var resultado = await servicio.ResponderAsync(
            new ConsultaChatbotRequestDto { Mensaje = "Hola" },
            DatosPrueba.PacienteSolicitante(20));

        Assert.NotNull(resultado.Accion);
        Assert.Equal("Ver más", resultado.Accion!.Etiqueta);
    }
}

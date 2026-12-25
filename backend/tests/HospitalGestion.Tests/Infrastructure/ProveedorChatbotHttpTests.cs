using System.Net;
using System.Text;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Infrastructure.Chatbot;
using HospitalGestion.Tests.Infrastructure.Fakes;
using Microsoft.Extensions.Options;

namespace HospitalGestion.Tests.Infrastructure;

public class ProveedorChatbotHttpTests
{
    private static readonly Uri WebhookUrl = new("https://chatbot.example.test/webhook");

    private static ChatbotOptions CrearOpciones(
        string? webhookUrl = null,
        string apiKey = "secreto",
        string headerName = "X-Api-Key",
        string prefix = "")
        => new()
        {
            WebhookUrl = webhookUrl ?? WebhookUrl.ToString(),
            ApiKey = apiKey,
            ApiKeyHeaderName = headerName,
            ApiKeyPrefix = prefix,
            TimeoutSeconds = 10
        };

    private static HttpResponseMessage RespuestaJson(
        string json,
        HttpStatusCode status = HttpStatusCode.OK)
        => new(status)
        {
            Content = new StringContent(json, Encoding.UTF8, "application/json")
        };

    [Fact]
    public async Task ConsultarAsync_Configurado_EnviaPostConApiKeyYDevuelveRespuesta()
    {
        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(RespuestaJson(
            """
            {
              "texto": "Respuesta del webhook",
              "sugerencias": ["Turnos", "Contacto"],
              "accion": {
                "tipo": "ruta",
                "to": "/especialidades",
                "etiqueta": "Ver especialidades"
              }
            }
            """)));
        using var client = new HttpClient(handler) { Timeout = TimeSpan.FromSeconds(5) };
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(CrearOpciones()));

        var respuesta = await proveedor.ConsultarAsync("Hola", true);

        Assert.Equal(HttpMethod.Post, handler.Metodo);
        Assert.Equal(WebhookUrl, handler.Url);
        Assert.Equal("secreto", handler.Headers["X-Api-Key"]);
        Assert.Contains("\"mensaje\":\"Hola\"", handler.Cuerpo);
        Assert.Contains("\"esPaciente\":true", handler.Cuerpo);
        Assert.Equal("Respuesta del webhook", respuesta.Texto);
        Assert.Equal(new[] { "Turnos", "Contacto" }, respuesta.Sugerencias);
        Assert.NotNull(respuesta.Accion);
        Assert.Equal("ruta", respuesta.Accion!.Tipo);
        Assert.Equal("/especialidades", respuesta.Accion.To);
        Assert.Equal("Ver especialidades", respuesta.Accion.Etiqueta);
    }

    [Fact]
    public async Task ConsultarAsync_ConPrefijoDeApiKey_EnviaHeaderAuthorizationCompleto()
    {
        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(RespuestaJson(
            """{ "texto": "Respuesta" }""")));
        using var client = new HttpClient(handler);
        var opciones = CrearOpciones(apiKey: "abc123", headerName: "Authorization", prefix: "Bearer ");
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(opciones));

        await proveedor.ConsultarAsync("Hola", false);

        Assert.Equal("Bearer abc123", handler.Headers["Authorization"]);
    }

    [Fact]
    public async Task ConsultarAsync_HttpNoExitoso_LanzaNoDisponibleSinFiltrarCuerpo()
    {
        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(RespuestaJson(
            "detalle interno del proveedor",
            HttpStatusCode.InternalServerError)));
        using var client = new HttpClient(handler);
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(CrearOpciones()));

        var excepcion = await Assert.ThrowsAsync<ChatbotNoDisponibleException>(() =>
            proveedor.ConsultarAsync("Hola", true));

        Assert.DoesNotContain("detalle interno", excepcion.Message);
    }

    [Fact]
    public async Task ConsultarAsync_JsonInvalido_LanzaNoDisponible()
    {
        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(RespuestaJson(
            "{ esto no es json")));
        using var client = new HttpClient(handler);
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(CrearOpciones()));

        await Assert.ThrowsAsync<ChatbotNoDisponibleException>(() =>
            proveedor.ConsultarAsync("Hola", true));
    }

    [Fact]
    public async Task ConsultarAsync_RespuestaSinTexto_LanzaNoDisponible()
    {
        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(RespuestaJson(
            """{ "texto": "   " }""")));
        using var client = new HttpClient(handler);
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(CrearOpciones()));

        await Assert.ThrowsAsync<ChatbotNoDisponibleException>(() =>
            proveedor.ConsultarAsync("Hola", true));
    }

    [Fact]
    public async Task ConsultarAsync_TokenCancelado_PropagaCancelacion()
    {
        var handler = new StubHttpMessageHandler((_, _) => Task.FromResult(RespuestaJson(
            """{ "texto": "Respuesta" }""")));
        using var client = new HttpClient(handler);
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(CrearOpciones()));
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            proveedor.ConsultarAsync("Hola", true, cts.Token));
    }

    [Fact]
    public async Task ConsultarAsync_TimeoutDelHttpClient_PropagaOperationCanceled()
    {
        var handler = new StubHttpMessageHandler(async (_, cancellationToken) =>
        {
            await Task.Delay(TimeSpan.FromSeconds(5), cancellationToken);
            return RespuestaJson("""{ "texto": "tarde" }""");
        });
        using var client = new HttpClient(handler)
        {
            Timeout = TimeSpan.FromMilliseconds(100)
        };
        var proveedor = new ProveedorChatbotHttp(client, Options.Create(CrearOpciones()));

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            proveedor.ConsultarAsync("Hola", true));
    }

    [Fact]
    public void Constructor_WebhookUrlInvalida_LanzaInvalidOperation()
    {
        using var client = new HttpClient();
        var opciones = CrearOpciones(webhookUrl: "no-es-url");

        Assert.Throws<InvalidOperationException>(() =>
            new ProveedorChatbotHttp(client, Options.Create(opciones)));
    }
}

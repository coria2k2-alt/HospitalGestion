using System.Net.Http.Json;
using System.Text.Json;
using HospitalGestion.Application.DTOs.Chatbot;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Chatbot;
using Microsoft.Extensions.Options;

namespace HospitalGestion.Infrastructure.Chatbot;

public class ProveedorChatbotHttp : IProveedorChatbot
{
    private const string MensajeNoDisponible =
        "No se pudo obtener respuesta del asistente virtual.";
    private const string MensajeRespuestaInvalida =
        "No se pudo obtener una respuesta válida del asistente virtual.";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly HttpClient _httpClient;
    private readonly ChatbotOptions _options;
    private readonly Uri _webhookUri;

    public ProveedorChatbotHttp(HttpClient httpClient, IOptions<ChatbotOptions> options)
    {
        _httpClient = httpClient;
        _options = options.Value;

        if (!Uri.TryCreate(_options.WebhookUrl, UriKind.Absolute, out var webhookUri)
            || (webhookUri.Scheme != Uri.UriSchemeHttp && webhookUri.Scheme != Uri.UriSchemeHttps))
        {
            throw new InvalidOperationException(
                "La URL del webhook del chatbot no es válida.");
        }

        _webhookUri = webhookUri;
    }

    public async Task<RespuestaChatbotDto> ConsultarAsync(
        string mensaje,
        bool esPaciente,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        using var request = new HttpRequestMessage(HttpMethod.Post, _webhookUri)
        {
            Content = JsonContent.Create(
                new ConsultaWebhookChatbot
                {
                    Mensaje = mensaje,
                    EsPaciente = esPaciente
                },
                options: JsonOptions)
        };

        if (!string.IsNullOrWhiteSpace(_options.ApiKey)
            && !string.IsNullOrWhiteSpace(_options.ApiKeyHeaderName))
        {
            var valor = $"{_options.ApiKeyPrefix ?? string.Empty}{_options.ApiKey}";
            request.Headers.TryAddWithoutValidation(_options.ApiKeyHeaderName, valor);
        }

        try
        {
            using var response = await _httpClient.SendAsync(
                request,
                HttpCompletionOption.ResponseHeadersRead,
                cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                throw new ChatbotNoDisponibleException(MensajeNoDisponible);
            }

            var respuesta = await response.Content.ReadFromJsonAsync<RespuestaWebhookChatbot>(
                JsonOptions,
                cancellationToken);

            if (respuesta is null || string.IsNullOrWhiteSpace(respuesta.Texto))
            {
                throw new ChatbotNoDisponibleException(MensajeRespuestaInvalida);
            }

            return new RespuestaChatbotDto
            {
                Texto = respuesta.Texto,
                Sugerencias = respuesta.Sugerencias ?? new List<string>(),
                Accion = respuesta.Accion is null
                    ? null
                    : new AccionChatbotDto
                    {
                        Tipo = respuesta.Accion.Tipo ?? string.Empty,
                        To = respuesta.Accion.To,
                        Etiqueta = respuesta.Accion.Etiqueta
                    }
            };
        }
        catch (HttpRequestException)
        {
            throw new ChatbotNoDisponibleException(MensajeNoDisponible);
        }
        catch (JsonException)
        {
            throw new ChatbotNoDisponibleException(MensajeRespuestaInvalida);
        }
        catch (NotSupportedException)
        {
            throw new ChatbotNoDisponibleException(MensajeRespuestaInvalida);
        }
    }
}

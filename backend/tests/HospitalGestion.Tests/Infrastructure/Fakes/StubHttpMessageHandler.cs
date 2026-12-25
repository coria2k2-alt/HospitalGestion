using System.Net.Http;

namespace HospitalGestion.Tests.Infrastructure.Fakes;

public sealed class StubHttpMessageHandler : HttpMessageHandler
{
    private readonly Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> _respuesta;

    public StubHttpMessageHandler(
        Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> respuesta)
    {
        _respuesta = respuesta;
    }

    public HttpMethod? Metodo { get; private set; }
    public Uri? Url { get; private set; }
    public IReadOnlyDictionary<string, string> Headers { get; private set; } =
        new Dictionary<string, string>();
    public string? Cuerpo { get; private set; }
    public CancellationToken UltimoToken { get; private set; }

    protected override async Task<HttpResponseMessage> SendAsync(
        HttpRequestMessage request,
        CancellationToken cancellationToken)
    {
        Metodo = request.Method;
        Url = request.RequestUri;
        Headers = request.Headers.ToDictionary(
            header => header.Key,
            header => string.Join(",", header.Value),
            StringComparer.OrdinalIgnoreCase);
        Cuerpo = request.Content is null
            ? null
            : await request.Content.ReadAsStringAsync(cancellationToken);
        UltimoToken = cancellationToken;

        return await _respuesta(request, cancellationToken);
    }
}

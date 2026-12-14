using Microsoft.Net.Http.Headers;

namespace HospitalGestion.API.Extensions;

public static class CorsExtensions
{
    public const string PolicyName = "FrontendReact";

    public static IServiceCollection AgregarCorsFrontend(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var origenes = ObtenerOrigenes(configuration);

        services.AddCors(options =>
        {
            options.AddPolicy(PolicyName, policy =>
            {
                if (origenes.Length > 0)
                {
                    policy.WithOrigins(origenes);
                }

                policy
                    .WithMethods(
                        HttpMethods.Get,
                        HttpMethods.Post,
                        HttpMethods.Put,
                        HttpMethods.Patch,
                        HttpMethods.Delete,
                        HttpMethods.Options)
                    .WithHeaders(
                        HeaderNames.Authorization,
                        HeaderNames.ContentType,
                        HeaderNames.Accept);
            });
        });

        return services;
    }

    private static string[] ObtenerOrigenes(IConfiguration configuration)
    {
        var configurados = configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
            ?? Array.Empty<string>();

        var origenes = new List<string>();

        foreach (var origen in configurados)
        {
            if (string.IsNullOrWhiteSpace(origen))
            {
                continue;
            }

            var valor = origen.Trim().TrimEnd('/');

            if (!Uri.TryCreate(valor, UriKind.Absolute, out var uri)
                || (uri.Scheme != Uri.UriSchemeHttp && uri.Scheme != Uri.UriSchemeHttps)
                || uri.AbsolutePath != "/"
                || !string.IsNullOrEmpty(uri.Query))
            {
                throw new InvalidOperationException(
                    $"El origen CORS '{origen}' debe ser una URL absoluta http/https sin ruta ni query, por ejemplo 'http://localhost:5173'.");
            }

            origenes.Add(valor);
        }

        return origenes.ToArray();
    }
}

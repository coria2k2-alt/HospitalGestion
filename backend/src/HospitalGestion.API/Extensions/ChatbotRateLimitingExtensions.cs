using System.Diagnostics;
using System.Globalization;
using System.Security.Claims;
using System.Threading.RateLimiting;
using HospitalGestion.Infrastructure.Chatbot;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Extensions.Options;

namespace HospitalGestion.API.Extensions;

public static class ChatbotRateLimitingExtensions
{
    public const string PolicyName = "Chatbot";

    public static IServiceCollection AgregarRateLimitingChatbot(this IServiceCollection services)
    {
        services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

            options.AddPolicy(PolicyName, httpContext =>
            {
                var chatbotOptions = httpContext.RequestServices
                    .GetRequiredService<IOptions<ChatbotOptions>>()
                    .Value;
                var usuarioId = httpContext.User.FindFirstValue(ClaimTypes.NameIdentifier);
                var particion = !string.IsNullOrWhiteSpace(usuarioId)
                    ? $"usuario:{usuarioId}"
                    : $"ip:{httpContext.Connection.RemoteIpAddress?.ToString() ?? "desconocida"}";

                return RateLimitPartition.GetFixedWindowLimiter(
                    particion,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = chatbotOptions.RateLimitPermits,
                        Window = TimeSpan.FromSeconds(chatbotOptions.RateLimitWindowSeconds),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    });
            });

            options.OnRejected = async (context, cancellationToken) =>
            {
                var httpContext = context.HttpContext;

                if (context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter))
                {
                    httpContext.Response.Headers.RetryAfter =
                        ((long)Math.Ceiling(retryAfter.TotalSeconds))
                        .ToString(CultureInfo.InvariantCulture);
                }

                var problemDetails = new ProblemDetails
                {
                    Status = StatusCodes.Status429TooManyRequests,
                    Title = "Demasiadas solicitudes",
                    Detail = "Se alcanzó el límite de consultas. Intentá nuevamente en un momento.",
                    Instance = httpContext.Request.Path
                };

                problemDetails.Extensions["traceId"] =
                    Activity.Current?.Id ?? httpContext.TraceIdentifier;

                httpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                httpContext.Response.ContentType = "application/problem+json";

                await httpContext.Response.WriteAsJsonAsync(
                    problemDetails,
                    options: null,
                    contentType: "application/problem+json",
                    cancellationToken: cancellationToken);
            };
        });

        return services;
    }
}

using System.Diagnostics;
using HospitalGestion.Application.Exceptions;
using Microsoft.AspNetCore.Mvc;

namespace HospitalGestion.API.Middleware;

public sealed class ExceptionHandlingMiddleware
{
    private const string MensajeErrorInterno = "Ocurrió un error inesperado. Contacte al administrador.";

    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException exception) when (EsCancelacionDelCliente(context, exception))
        {
            _logger.LogDebug(
                "La petición fue cancelada por el cliente. TraceId: {TraceId}",
                context.TraceIdentifier);
        }
        catch (Exception exception)
        {
            if (context.Response.HasStarted)
            {
                _logger.LogError(
                    exception,
                    "No se pudo manejar la excepción porque la respuesta ya había comenzado. TraceId: {TraceId}",
                    context.TraceIdentifier);
                throw;
            }

            await EscribirRespuestaAsync(context, exception);
        }
    }

    private async Task EscribirRespuestaAsync(HttpContext context, Exception exception)
    {
        if (context.RequestAborted.IsCancellationRequested)
        {
            _logger.LogDebug(
                "Se omitió la respuesta de error porque el cliente canceló la petición. TraceId: {TraceId}",
                context.TraceIdentifier);
            return;
        }

        var (status, title, detail) = Mapear(exception);

        if (status is StatusCodes.Status503ServiceUnavailable or StatusCodes.Status504GatewayTimeout)
        {
            _logger.LogWarning(
                exception,
                "Servicio externo no disponible o tiempo de espera agotado con HTTP {StatusCode}. TraceId: {TraceId}",
                status,
                context.TraceIdentifier);
        }
        else if (status >= StatusCodes.Status500InternalServerError)
        {
            _logger.LogError(
                exception,
                "Error no controlado. TraceId: {TraceId}",
                context.TraceIdentifier);
        }
        else
        {
            _logger.LogWarning(
                exception,
                "Error controlado con HTTP {StatusCode}. TraceId: {TraceId}",
                status,
                context.TraceIdentifier);
        }

        var problemDetails = new ProblemDetails
        {
            Status = status,
            Title = title,
            Detail = detail,
            Instance = context.Request.Path
        };

        problemDetails.Extensions["traceId"] = Activity.Current?.Id ?? context.TraceIdentifier;

        context.Response.Headers.Clear();
        context.Response.StatusCode = status;
        context.Response.ContentLength = null;

        try
        {
            await context.Response.WriteAsJsonAsync(
                problemDetails,
                options: null,
                contentType: "application/problem+json",
                cancellationToken: context.RequestAborted);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            _logger.LogDebug(
                "La respuesta de error no pudo escribirse porque el cliente canceló la petición. TraceId: {TraceId}",
                context.TraceIdentifier);
        }
    }

    private static bool EsCancelacionDelCliente(
        HttpContext context,
        OperationCanceledException exception)
    {
        if (context.RequestAborted.IsCancellationRequested)
        {
            return true;
        }

        return exception.CancellationToken == context.RequestAborted
            || (exception.InnerException is OperationCanceledException inner
                && inner.CancellationToken == context.RequestAborted);
    }

    private static (int Status, string Title, string Detail) Mapear(Exception exception) => exception switch
    {
        ValidationException ex => (StatusCodes.Status400BadRequest, "Solicitud inválida", ex.Message),
        UnauthorizedException ex => (StatusCodes.Status401Unauthorized, "No autorizado", ex.Message),
        ForbiddenException ex => (StatusCodes.Status403Forbidden, "Acceso denegado", ex.Message),
        NotFoundException ex => (StatusCodes.Status404NotFound, "Recurso no encontrado", ex.Message),
        ConflictException ex => (StatusCodes.Status409Conflict, "Conflicto", ex.Message),
        ChatbotNoDisponibleException ex => (StatusCodes.Status503ServiceUnavailable, "Servicio no disponible", ex.Message),
        OperationCanceledException => (StatusCodes.Status504GatewayTimeout, "Tiempo de espera agotado", "La operación excedió el tiempo de espera."),
        _ => (StatusCodes.Status500InternalServerError, "Error interno", MensajeErrorInterno)
    };
}

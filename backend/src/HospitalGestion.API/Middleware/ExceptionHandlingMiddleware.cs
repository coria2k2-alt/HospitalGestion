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
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            _logger.LogInformation(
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
        var (status, title, detail) = Mapear(exception);

        if (status >= StatusCodes.Status500InternalServerError)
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

        await context.Response.WriteAsJsonAsync(
            problemDetails,
            options: null,
            contentType: "application/problem+json",
            cancellationToken: context.RequestAborted);
    }

    private static (int Status, string Title, string Detail) Mapear(Exception exception) => exception switch
    {
        ValidationException ex => (StatusCodes.Status400BadRequest, "Solicitud inválida", ex.Message),
        UnauthorizedException ex => (StatusCodes.Status401Unauthorized, "No autorizado", ex.Message),
        ForbiddenException ex => (StatusCodes.Status403Forbidden, "Acceso denegado", ex.Message),
        NotFoundException ex => (StatusCodes.Status404NotFound, "Recurso no encontrado", ex.Message),
        ConflictException ex => (StatusCodes.Status409Conflict, "Conflicto", ex.Message),
        _ => (StatusCodes.Status500InternalServerError, "Error interno", MensajeErrorInterno)
    };
}

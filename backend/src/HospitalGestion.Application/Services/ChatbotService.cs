using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Chatbot;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Chatbot;
using HospitalGestion.Application.Interfaces.Services;

namespace HospitalGestion.Application.Services;

public class ChatbotService : IChatbotService
{
    private const int LongitudMaximaMensaje = 300;
    private const int LongitudMaximaRespuesta = 2000;
    private const int LongitudMaximaSugerencia = 80;
    private const int MaximoSugerencias = 5;
    private const string TipoAccionRuta = "ruta";
    private const string TipoAccionWhatsapp = "whatsapp";
    private const string RutaTurnosPaciente = "/paciente/turnos/nuevo";
    private const string RutaEspecialidades = "/especialidades";

    private readonly IProveedorChatbot _proveedorChatbot;

    public ChatbotService(IProveedorChatbot proveedorChatbot)
    {
        _proveedorChatbot = proveedorChatbot;
    }

    public async Task<RespuestaChatbotDto> ResponderAsync(
        ConsultaChatbotRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);
        ArgumentNullException.ThrowIfNull(solicitante);
        cancellationToken.ThrowIfCancellationRequested();

        var mensaje = ValidarMensaje(request.Mensaje);
        var respuesta = await _proveedorChatbot.ConsultarAsync(
            mensaje,
            solicitante.EsPaciente,
            cancellationToken);

        cancellationToken.ThrowIfCancellationRequested();

        return SanitizarRespuesta(respuesta, solicitante);
    }

    private static string ValidarMensaje(string? mensaje)
    {
        if (string.IsNullOrWhiteSpace(mensaje))
        {
            throw new ValidationException("La consulta es obligatoria.");
        }

        var normalizado = mensaje.Trim();

        if (normalizado.Length > LongitudMaximaMensaje)
        {
            throw new ValidationException(
                $"La consulta no puede superar los {LongitudMaximaMensaje} caracteres.");
        }

        return normalizado;
    }

    private static RespuestaChatbotDto SanitizarRespuesta(
        RespuestaChatbotDto? respuesta,
        SolicitanteContexto solicitante)
    {
        if (respuesta is null || string.IsNullOrWhiteSpace(respuesta.Texto))
        {
            throw new ChatbotNoDisponibleException(
                "No se pudo obtener una respuesta válida del asistente virtual.");
        }

        var texto = LimitarTexto(respuesta.Texto.Trim(), LongitudMaximaRespuesta);
        var sugerencias = (respuesta.Sugerencias ?? Array.Empty<string>())
            .Where(sugerencia => !string.IsNullOrWhiteSpace(sugerencia))
            .Select(sugerencia => LimitarTexto(sugerencia.Trim(), LongitudMaximaSugerencia))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .Take(MaximoSugerencias)
            .ToList();

        return new RespuestaChatbotDto
        {
            Texto = texto,
            Sugerencias = sugerencias,
            Accion = SanitizarAccion(respuesta.Accion, solicitante)
        };
    }

    private static AccionChatbotDto? SanitizarAccion(
        AccionChatbotDto? accion,
        SolicitanteContexto solicitante)
    {
        if (accion is null || string.IsNullOrWhiteSpace(accion.Tipo))
        {
            return null;
        }

        var tipo = accion.Tipo.Trim().ToLowerInvariant();

        if (tipo == TipoAccionWhatsapp)
        {
            return new AccionChatbotDto { Tipo = TipoAccionWhatsapp };
        }

        if (tipo != TipoAccionRuta || string.IsNullOrWhiteSpace(accion.To))
        {
            return null;
        }

        var destino = accion.To.Trim();

        if (destino == RutaTurnosPaciente)
        {
            if (!solicitante.EsPaciente)
            {
                return null;
            }
        }
        else if (destino != RutaEspecialidades)
        {
            return null;
        }

        var etiqueta = string.IsNullOrWhiteSpace(accion.Etiqueta)
            ? "Ver más"
            : LimitarTexto(accion.Etiqueta.Trim(), LongitudMaximaSugerencia);

        return new AccionChatbotDto
        {
            Tipo = TipoAccionRuta,
            To = destino,
            Etiqueta = etiqueta
        };
    }

    private static string LimitarTexto(string texto, int longitudMaxima)
        => texto.Length <= longitudMaxima ? texto : texto[..longitudMaxima];
}

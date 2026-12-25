using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using HospitalGestion.Application.DTOs.Chatbot;
using HospitalGestion.Application.Interfaces.Chatbot;

namespace HospitalGestion.Application.Services;

public class ProveedorChatbotInstitucional : IProveedorChatbot
{
    private const string NombreHospital = "Hospital General del Centro";
    private const string MensajeBienvenida =
        "Hola. Soy el asistente virtual del Hospital General del Centro. Puedo ayudarte con cómo sacar un turno, especialidades, horarios, guardia y contacto o WhatsApp. Elegí una opción o escribí tu consulta.";
    private const string MensajeFallback =
        "No tengo información cargada para esa consulta. Puedo ayudarte con turnos, especialidades, horarios, guardia y contacto o WhatsApp.";
    private const string RecomendacionUrgencia =
        "Ante una urgencia, acercate a la guardia o llamá al número de contacto.";
    private const string DetalleGuiaPacientes =
        "Recomendaciones para una atención ágil:\n" +
        "Solicitá tus turnos desde el portal o por teléfono.\n" +
        "Presentate 15 minutos antes con DNI y credencial de obra social.\n" +
        "Si no podés asistir, cancelá el turno con anticipación.\n" +
        "Ante una urgencia, acercate a la guardia o llamá al número de contacto.";
    private const string DetalleContacto =
        "Atención telefónica y presencial:\n" +
        "Guardia médica 24 horas: (011) 5555-0100\n" +
        "Consultas administrativas: (011) 5555-0110\n" +
        "Av. de la Salud 1450, Ciudad\n" +
        "contacto@hospitalgeneral.gob.ar";

    private static readonly string[] SugerenciasInstitucionales =
    {
        "Cómo sacar turno",
        "Especialidades",
        "Horarios",
        "Guardia y contacto",
        "WhatsApp"
    };

    private static readonly string[] OrdenIntenciones =
    {
        "urgencia",
        "turnos",
        "especialidades",
        "horarios",
        "whatsapp",
        "contacto"
    };

    private static readonly IReadOnlyDictionary<string, string[]> ClavesPorIntencion =
        new Dictionary<string, string[]>
        {
            ["urgencia"] = new[] { "guardia", "urgencia", "emergencia", "24" },
            ["turnos"] = new[] { "turno", "sacar", "reserv", "reprogram", "cancel", "cita" },
            ["especialidades"] = new[] { "especialidad", "equipo", "medico", "medica" },
            ["horarios"] = new[] { "horario", "atencion", "abierto", "abren", "cierran" },
            ["whatsapp"] = new[] { "whatsapp", "wsp", "wasap", "mensaje", "escrib" },
            ["contacto"] = new[]
            {
                "contacto", "telefono", "llam", "email", "correo", "direccion", "ubicacion",
                "donde", "hablar", "humano", "comunic", "consultas"
            }
        };

    public Task<RespuestaChatbotDto> ConsultarAsync(
        string mensaje,
        bool esPaciente,
        CancellationToken cancellationToken = default)
    {
        cancellationToken.ThrowIfCancellationRequested();

        var consulta = Normalizar(mensaje);

        if (string.IsNullOrWhiteSpace(consulta))
        {
            return Task.FromResult(CrearRespuesta(MensajeBienvenida));
        }

        var intencion = DetectarIntencion(consulta);

        var respuesta = intencion switch
        {
            "urgencia" => CrearRespuesta($"{RecomendacionUrgencia}\n\n{DetalleContacto}"),
            "turnos" => CrearRespuesta(
                $"Según la guía para pacientes:\n{DetalleGuiaPacientes}",
                esPaciente
                    ? new AccionChatbotDto
                    {
                        Tipo = "ruta",
                        To = "/paciente/turnos/nuevo",
                        Etiqueta = "Sacar turno"
                    }
                    : null),
            "especialidades" => CrearRespuesta(
                "Podés consultar las especialidades y equipos disponibles en la sección Equipos y especialidades del portal.",
                new AccionChatbotDto
                {
                    Tipo = "ruta",
                    To = "/especialidades",
                    Etiqueta = "Ver especialidades"
                }),
            "horarios" => CrearRespuesta(
                $"La información institucional disponible sobre horarios y contacto es:\n{DetalleContacto}\nPara otros horarios, consultá con el hospital por los canales de contacto."),
            "whatsapp" => CrearRespuesta(
                $"Podés escribirnos por WhatsApp desde el botón de acceso directo si está disponible. También podés comunicarte por los canales institucionales:\n{DetalleContacto}",
                new AccionChatbotDto { Tipo = "whatsapp" }),
            "contacto" => CrearRespuesta(
                $"Estos son los datos de contacto institucionales:\n{DetalleContacto}",
                new AccionChatbotDto { Tipo = "whatsapp" }),
            _ => CrearRespuesta(MensajeFallback)
        };

        return Task.FromResult(respuesta);
    }

    private static RespuestaChatbotDto CrearRespuesta(
        string texto,
        AccionChatbotDto? accion = null)
        => new()
        {
            Texto = texto,
            Sugerencias = SugerenciasInstitucionales.ToArray(),
            Accion = accion
        };

    private static string? DetectarIntencion(string consulta)
    {
        var palabras = Regex
            .Split(consulta, "[^a-z0-9]+")
            .Where(palabra => !string.IsNullOrWhiteSpace(palabra))
            .ToArray();

        foreach (var intencion in OrdenIntenciones)
        {
            if (ClavesPorIntencion[intencion].Any(clave =>
                    palabras.Any(palabra => palabra.StartsWith(clave, StringComparison.Ordinal))))
            {
                return intencion;
            }
        }

        return null;
    }

    private static string Normalizar(string? texto)
    {
        if (string.IsNullOrWhiteSpace(texto))
        {
            return string.Empty;
        }

        var descompuesto = texto.Trim().ToLowerInvariant().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(descompuesto.Length);
        var espacioPrevio = false;

        foreach (var caracter in descompuesto)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(caracter) == UnicodeCategory.NonSpacingMark)
            {
                continue;
            }

            if (char.IsWhiteSpace(caracter))
            {
                if (!espacioPrevio && builder.Length > 0)
                {
                    builder.Append(' ');
                    espacioPrevio = true;
                }

                continue;
            }

            builder.Append(caracter);
            espacioPrevio = false;
        }

        return builder.ToString().Trim();
    }
}

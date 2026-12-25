namespace HospitalGestion.Infrastructure.Chatbot;

internal sealed class ConsultaWebhookChatbot
{
    public string Mensaje { get; set; } = string.Empty;
    public bool EsPaciente { get; set; }
}

internal sealed class RespuestaWebhookChatbot
{
    public string? Texto { get; set; }
    public List<string>? Sugerencias { get; set; }
    public AccionWebhookChatbot? Accion { get; set; }
}

internal sealed class AccionWebhookChatbot
{
    public string? Tipo { get; set; }
    public string? To { get; set; }
    public string? Etiqueta { get; set; }
}

namespace HospitalGestion.Application.DTOs.Chatbot;

public class RespuestaChatbotDto
{
    public string Texto { get; set; } = string.Empty;
    public IReadOnlyList<string> Sugerencias { get; set; } = Array.Empty<string>();
    public AccionChatbotDto? Accion { get; set; }
}

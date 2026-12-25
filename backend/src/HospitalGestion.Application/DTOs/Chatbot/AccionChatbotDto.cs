namespace HospitalGestion.Application.DTOs.Chatbot;

public class AccionChatbotDto
{
    public string Tipo { get; set; } = string.Empty;
    public string? To { get; set; }
    public string? Etiqueta { get; set; }
}

using HospitalGestion.Application.DTOs.Chatbot;

namespace HospitalGestion.Application.Interfaces.Chatbot;

public interface IProveedorChatbot
{
    Task<RespuestaChatbotDto> ConsultarAsync(
        string mensaje,
        bool esPaciente,
        CancellationToken cancellationToken = default);
}

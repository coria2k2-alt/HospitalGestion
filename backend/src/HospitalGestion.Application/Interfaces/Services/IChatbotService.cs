using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Chatbot;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IChatbotService
{
    Task<RespuestaChatbotDto> ResponderAsync(
        ConsultaChatbotRequestDto request,
        SolicitanteContexto solicitante,
        CancellationToken cancellationToken = default);
}

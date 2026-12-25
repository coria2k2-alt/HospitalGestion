using HospitalGestion.API.Extensions;
using HospitalGestion.Application.DTOs.Chatbot;
using HospitalGestion.Application.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace HospitalGestion.API.Controllers;

[ApiController]
[Route("api/chatbot")]
[Authorize]
[EnableRateLimiting(ChatbotRateLimitingExtensions.PolicyName)]
public sealed class ChatbotController : ControllerBase
{
    private readonly IChatbotService _chatbotService;

    public ChatbotController(IChatbotService chatbotService)
    {
        _chatbotService = chatbotService;
    }

    [HttpPost("consulta")]
    [RequestSizeLimit(4096)]
    public async Task<ActionResult<RespuestaChatbotDto>> Consultar(
        [FromBody] ConsultaChatbotRequestDto request,
        CancellationToken cancellationToken)
    {
        var respuesta = await _chatbotService.ResponderAsync(
            request,
            User.ObtenerSolicitante(),
            cancellationToken);

        return Ok(respuesta);
    }
}

using HospitalGestion.Application.DTOs.Chatbot;
using HospitalGestion.Application.Interfaces.Chatbot;

namespace HospitalGestion.Tests.Application.Fakes;

public sealed class FakeProveedorChatbot : IProveedorChatbot
{
    public int Llamadas { get; private set; }
    public string? UltimoMensaje { get; private set; }
    public bool? UltimoEsPaciente { get; private set; }
    public CancellationToken UltimoToken { get; private set; }
    public Func<string, bool, CancellationToken, Task<RespuestaChatbotDto>>? Respuesta { get; set; }
    public Exception? Excepcion { get; set; }

    public Task<RespuestaChatbotDto> ConsultarAsync(
        string mensaje,
        bool esPaciente,
        CancellationToken cancellationToken = default)
    {
        Llamadas++;
        UltimoMensaje = mensaje;
        UltimoEsPaciente = esPaciente;
        UltimoToken = cancellationToken;

        if (Excepcion is not null)
        {
            return Task.FromException<RespuestaChatbotDto>(Excepcion);
        }

        if (Respuesta is not null)
        {
            return Respuesta(mensaje, esPaciente, cancellationToken);
        }

        return Task.FromResult(new RespuestaChatbotDto
        {
            Texto = "Respuesta de prueba",
            Sugerencias = Array.Empty<string>()
        });
    }
}

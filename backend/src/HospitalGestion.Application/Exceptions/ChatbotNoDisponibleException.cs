namespace HospitalGestion.Application.Exceptions;

public class ChatbotNoDisponibleException : Exception
{
    public ChatbotNoDisponibleException(string message) : base(message)
    {
    }
}

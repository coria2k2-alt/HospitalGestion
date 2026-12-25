namespace HospitalGestion.Infrastructure.Chatbot;

public sealed class ChatbotOptions
{
    public const string SectionName = "Chatbot";

    public string WebhookUrl { get; set; } = string.Empty;
    public string ApiKey { get; set; } = string.Empty;
    public string ApiKeyHeaderName { get; set; } = "X-Api-Key";
    public string ApiKeyPrefix { get; set; } = string.Empty;
    public int TimeoutSeconds { get; set; } = 10;
    public int RateLimitPermits { get; set; } = 10;
    public int RateLimitWindowSeconds { get; set; } = 60;
}

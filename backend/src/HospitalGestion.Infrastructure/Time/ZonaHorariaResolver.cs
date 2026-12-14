namespace HospitalGestion.Infrastructure.Time;

public static class ZonaHorariaResolver
{
    private static readonly IReadOnlyDictionary<string, string> Equivalencias =
        new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
        {
            ["America/Buenos_Aires"] = "Argentina Standard Time",
            ["Argentina Standard Time"] = "America/Buenos_Aires"
        };

    public static TimeZoneInfo Resolver(string id)
    {
        if (string.IsNullOrWhiteSpace(id))
        {
            throw new InvalidOperationException("La zona horaria del hospital no está configurada.");
        }

        if (TimeZoneInfo.TryFindSystemTimeZoneById(id, out var zonaHoraria))
        {
            return zonaHoraria!;
        }

        if (Equivalencias.TryGetValue(id, out var equivalente)
            && TimeZoneInfo.TryFindSystemTimeZoneById(equivalente, out zonaHoraria))
        {
            return zonaHoraria!;
        }

        throw new InvalidOperationException(
            $"No se pudo resolver la zona horaria '{id}'. Configurá Agenda:ZonaHoraria con un identificador válido.");
    }
}

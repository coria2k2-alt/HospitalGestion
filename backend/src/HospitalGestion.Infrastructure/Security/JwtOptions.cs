using System.ComponentModel.DataAnnotations;

namespace HospitalGestion.Infrastructure.Security;

public sealed class JwtOptions
{
    public const string SectionName = "Jwt";

    [Required(ErrorMessage = "Jwt:Issuer es obligatorio.")]
    public string Issuer { get; set; } = string.Empty;

    [Required(ErrorMessage = "Jwt:Audience es obligatorio.")]
    public string Audience { get; set; } = string.Empty;

    [Required(ErrorMessage = "Jwt:Key es obligatorio.")]
    [MinLength(32, ErrorMessage = "Jwt:Key debe tener al menos 32 caracteres.")]
    public string Key { get; set; } = string.Empty;

    [Range(1, 1440, ErrorMessage = "Jwt:ExpiraMinutos debe estar entre 1 y 1440.")]
    public int ExpiraMinutos { get; set; } = 60;
}

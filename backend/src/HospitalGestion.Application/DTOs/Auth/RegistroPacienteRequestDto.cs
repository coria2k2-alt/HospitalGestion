namespace HospitalGestion.Application.DTOs.Auth;

public class RegistroPacienteRequestDto
{
    public string Nombre { get; set; } = string.Empty;
    public string Apellido { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public DateTime FechaNacimiento { get; set; }
    public string? Direccion { get; set; }
    public string? Telefono { get; set; }
    public string? ObraSocial { get; set; }
    public string? NumeroAfiliado { get; set; }
}

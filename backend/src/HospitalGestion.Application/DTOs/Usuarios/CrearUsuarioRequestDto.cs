namespace HospitalGestion.Application.DTOs.Usuarios;

public class CrearUsuarioRequestDto
{
    public string Nombre { get; set; } = string.Empty;
    public string Apellido { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public string Password { get; set; } = string.Empty;
    public int RolId { get; set; }

    public string? Cargo { get; set; }
    public string? Matricula { get; set; }
    public string? TelefonoContacto { get; set; }
    public int? EspecialidadId { get; set; }
    public DateTime? FechaNacimiento { get; set; }
    public string? Direccion { get; set; }
    public string? Telefono { get; set; }
    public string? ObraSocial { get; set; }
    public string? NumeroAfiliado { get; set; }
}

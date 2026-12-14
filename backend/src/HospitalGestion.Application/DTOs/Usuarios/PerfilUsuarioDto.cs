namespace HospitalGestion.Application.DTOs.Usuarios;

public class PerfilUsuarioDto : UsuarioDto
{
    public int? MedicoId { get; set; }
    public int? PacienteId { get; set; }
    public string? Cargo { get; set; }
    public string? Matricula { get; set; }
    public string? TelefonoContacto { get; set; }
    public DateTime? FechaNacimiento { get; set; }
    public string? Direccion { get; set; }
    public string? Telefono { get; set; }
    public string? ObraSocial { get; set; }
    public string? NumeroAfiliado { get; set; }
}

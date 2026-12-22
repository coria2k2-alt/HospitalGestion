using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Usuarios;

public class UsuarioDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Apellido { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public EstadoUsuario Estado { get; set; }
    public int RolId { get; set; }
    public string RolNombre { get; set; } = string.Empty;
    public DateTime FechaCreacion { get; set; }
    public string? Matricula { get; set; }
    public string? TelefonoContacto { get; set; }
    public int? EspecialidadId { get; set; }
    public string? EspecialidadNombre { get; set; }
}

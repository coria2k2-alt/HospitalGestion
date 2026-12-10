using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Domain.Entities;

public class Usuario
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Apellido { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public EstadoUsuario Estado { get; set; } = EstadoUsuario.Activo;
    public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

    public int RolId { get; set; }
    public Rol Rol { get; set; } = null!;

    public Administrador? Administrador { get; set; }
    public Medico? Medico { get; set; }
    public Paciente? Paciente { get; set; }
}

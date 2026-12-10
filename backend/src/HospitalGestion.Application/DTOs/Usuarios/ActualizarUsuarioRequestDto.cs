using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Usuarios;

public class ActualizarUsuarioRequestDto
{
    public string Nombre { get; set; } = string.Empty;
    public string Apellido { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public EstadoUsuario Estado { get; set; }
    public int RolId { get; set; }
}

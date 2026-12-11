using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Usuarios;

public class CambiarEstadoUsuarioRequestDto
{
    public EstadoUsuario Estado { get; set; }
}

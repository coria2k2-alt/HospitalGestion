using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class UsuarioMapper
{
    public static UsuarioDto ToDto(Usuario usuario, string rolNombre) => new()
    {
        Id = usuario.Id,
        Nombre = usuario.Nombre,
        Apellido = usuario.Apellido,
        Email = usuario.Email,
        Dni = usuario.Dni,
        Estado = usuario.Estado,
        RolId = usuario.RolId,
        RolNombre = rolNombre,
        FechaCreacion = usuario.FechaCreacion
    };
}

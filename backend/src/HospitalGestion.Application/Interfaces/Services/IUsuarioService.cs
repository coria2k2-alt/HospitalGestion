using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IUsuarioService
{
    Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(
        string? rol = null,
        EstadoUsuario? estado = null,
        string? busqueda = null,
        CancellationToken cancellationToken = default);

    Task<UsuarioDto> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);

    Task<PerfilUsuarioDto> ObtenerPerfilAsync(int id, CancellationToken cancellationToken = default);

    Task<UsuarioDto> CrearAsync(CrearUsuarioRequestDto request, CancellationToken cancellationToken = default);

    Task<UsuarioDto> ActualizarAsync(int id, ActualizarUsuarioRequestDto request, CancellationToken cancellationToken = default);

    Task<PerfilUsuarioDto> ActualizarPerfilAsync(
        int id,
        ActualizarPerfilRequestDto request,
        CancellationToken cancellationToken = default);

    Task CambiarEstadoAsync(int id, EstadoUsuario estado, CancellationToken cancellationToken = default);

    Task EliminarAsync(int id, CancellationToken cancellationToken = default);
}

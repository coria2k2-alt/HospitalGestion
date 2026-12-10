using HospitalGestion.Application.DTOs.Usuarios;

namespace HospitalGestion.Application.Interfaces.Services;

public interface IUsuarioService
{
    Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(CancellationToken cancellationToken = default);
    Task<UsuarioDto> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default);
    Task<UsuarioDto> CrearAsync(CrearUsuarioRequestDto request, CancellationToken cancellationToken = default);
    Task<UsuarioDto> ActualizarAsync(int id, ActualizarUsuarioRequestDto request, CancellationToken cancellationToken = default);
    Task EliminarAsync(int id, CancellationToken cancellationToken = default);
}

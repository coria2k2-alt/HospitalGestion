using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.DTOs.Medicos;

public class MedicoGestionDto
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public string Matricula { get; set; } = string.Empty;
    public string TelefonoContacto { get; set; } = string.Empty;
    public EstadoUsuario Estado { get; set; }
    public int? EspecialidadAsignadaId { get; set; }
    public string? EspecialidadAsignadaNombre { get; set; }
    public IReadOnlyList<string> Especialidades { get; set; } = Array.Empty<string>();
}

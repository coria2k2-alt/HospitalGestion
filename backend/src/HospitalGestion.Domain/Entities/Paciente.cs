namespace HospitalGestion.Domain.Entities;

public class Paciente
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;
    public DateTime FechaNacimiento { get; set; }
    public string? Direccion { get; set; }
    public string? Telefono { get; set; }
    public string? ObraSocial { get; set; }
    public string? NumeroAfiliado { get; set; }
}

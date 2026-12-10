namespace HospitalGestion.Domain.Entities;

public class Administrador
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;
    public string Cargo { get; set; } = string.Empty;
}

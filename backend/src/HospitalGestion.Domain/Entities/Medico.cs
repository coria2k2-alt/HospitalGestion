namespace HospitalGestion.Domain.Entities;

public class Medico
{
    public int Id { get; set; }
    public int UsuarioId { get; set; }
    public Usuario Usuario { get; set; } = null!;
    public string Matricula { get; set; } = string.Empty;
    public string TelefonoContacto { get; set; } = string.Empty;
    public int? EspecialidadId { get; set; }
    public Especialidad? Especialidad { get; set; }
}

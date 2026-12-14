namespace HospitalGestion.Application.DTOs.Especialidades;

public class EspecialidadDto
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public int DuracionTurnoMinutos { get; set; }
    public bool Activa { get; set; }
}

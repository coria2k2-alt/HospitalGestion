namespace HospitalGestion.Application.DTOs.Especialidades;

public class CrearEspecialidadRequestDto
{
    public string Nombre { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public int DuracionTurnoMinutos { get; set; }
    public bool Activa { get; set; } = true;
}

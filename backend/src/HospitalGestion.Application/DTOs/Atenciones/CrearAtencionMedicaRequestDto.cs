namespace HospitalGestion.Application.DTOs.Atenciones;

public class CrearAtencionMedicaRequestDto
{
    public int TurnoId { get; set; }
    public string Diagnostico { get; set; } = string.Empty;
    public string? Tratamiento { get; set; }
}

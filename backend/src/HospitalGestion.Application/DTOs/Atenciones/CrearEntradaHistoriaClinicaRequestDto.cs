namespace HospitalGestion.Application.DTOs.Atenciones;

public class CrearEntradaHistoriaClinicaRequestDto
{
    public int AtencionMedicaId { get; set; }
    public string Contenido { get; set; } = string.Empty;
}

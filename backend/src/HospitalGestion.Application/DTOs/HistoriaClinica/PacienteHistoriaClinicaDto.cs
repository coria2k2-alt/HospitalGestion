namespace HospitalGestion.Application.DTOs.HistoriaClinica;

public class PacienteHistoriaClinicaDto
{
    public int PacienteId { get; set; }
    public string NombreCompleto { get; set; } = string.Empty;
    public string Dni { get; set; } = string.Empty;
    public DateTime FechaNacimiento { get; set; }
    public string? ObraSocial { get; set; }
    public string? NumeroAfiliado { get; set; }
}

namespace HospitalGestion.Application.DTOs.HistoriaClinica;

public class BusquedaPacientesHistoriaClinicaDto
{
    public IReadOnlyList<PacienteHistoriaClinicaDto> Pacientes { get; set; } = Array.Empty<PacienteHistoriaClinicaDto>();
    public int Total { get; set; }
    public int Pagina { get; set; }
    public int TamanoPagina { get; set; }
}

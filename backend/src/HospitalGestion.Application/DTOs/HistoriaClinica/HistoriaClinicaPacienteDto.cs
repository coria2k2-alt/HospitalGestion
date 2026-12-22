using HospitalGestion.Application.DTOs.Atenciones;

namespace HospitalGestion.Application.DTOs.HistoriaClinica;

public class HistoriaClinicaPacienteDto
{
    public PacienteHistoriaClinicaDto Paciente { get; set; } = new();
    public IReadOnlyList<AtencionMedicaDto> Atenciones { get; set; } = Array.Empty<AtencionMedicaDto>();
    public IReadOnlyList<EntradaHistoriaClinicaDto> Entradas { get; set; } = Array.Empty<EntradaHistoriaClinicaDto>();
}

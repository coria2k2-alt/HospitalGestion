using HospitalGestion.Application.DTOs.Atenciones;
using HospitalGestion.Application.DTOs.HistoriaClinica;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Mappings;

public static class HistoriaClinicaMapper
{
    public static PacienteHistoriaClinicaDto ToPacienteDto(Paciente paciente) => new()
    {
        PacienteId = paciente.Id,
        NombreCompleto = NombreCompleto(paciente.Usuario),
        Dni = paciente.Usuario?.Dni ?? string.Empty,
        FechaNacimiento = paciente.FechaNacimiento,
        ObraSocial = paciente.ObraSocial,
        NumeroAfiliado = paciente.NumeroAfiliado
    };

    public static BusquedaPacientesHistoriaClinicaDto ToBusquedaDto(
        IReadOnlyList<Paciente> pacientes,
        int total,
        int pagina,
        int tamanoPagina) => new()
    {
        Pacientes = pacientes.Select(ToPacienteDto).ToList(),
        Total = total,
        Pagina = pagina,
        TamanoPagina = tamanoPagina
    };

    public static HistoriaClinicaPacienteDto ToDto(
        Paciente paciente,
        IReadOnlyList<AtencionMedica> atenciones,
        IReadOnlyList<EntradaHistoriaClinica> entradas) => new()
    {
        Paciente = ToPacienteDto(paciente),
        Atenciones = atenciones.Select(AtencionMedicaMapper.ToDto).ToList(),
        Entradas = EntradaHistoriaClinicaMapper.ToDtoList(entradas)
    };

    private static string NombreCompleto(Usuario? usuario)
        => usuario is null ? string.Empty : $"{usuario.Nombre} {usuario.Apellido}".Trim();
}

namespace HospitalGestion.Domain.Entities;

public class Especialidad
{
    public int Id { get; set; }
    public string Nombre { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public int DuracionTurnoMinutos { get; set; } = 30;
    public bool Activa { get; set; } = true;

    public ICollection<DisponibilidadHoraria> Disponibilidades { get; set; } = new List<DisponibilidadHoraria>();
    public ICollection<Turno> Turnos { get; set; } = new List<Turno>();
    public ICollection<Medico> Medicos { get; set; } = new List<Medico>();
}

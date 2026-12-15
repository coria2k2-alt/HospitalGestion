using HospitalGestion.Domain.Entities;
using HospitalGestion.Infrastructure.Persistence.Seeding;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Rol> Roles => Set<Rol>();
    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<Administrador> Administradores => Set<Administrador>();
    public DbSet<Medico> Medicos => Set<Medico>();
    public DbSet<Paciente> Pacientes => Set<Paciente>();
    public DbSet<Especialidad> Especialidades => Set<Especialidad>();
    public DbSet<DisponibilidadHoraria> DisponibilidadesHorarias => Set<DisponibilidadHoraria>();
    public DbSet<Turno> Turnos => Set<Turno>();
    public DbSet<AtencionMedica> AtencionesMedicas => Set<AtencionMedica>();
    public DbSet<EntradaHistoriaClinica> EntradasHistoriaClinica => Set<EntradaHistoriaClinica>();
    public DbSet<RecetaMedica> RecetasMedicas => Set<RecetaMedica>();
    public DbSet<ItemReceta> ItemsReceta => Set<ItemReceta>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        SeedData.Aplicar(modelBuilder);
    }
}

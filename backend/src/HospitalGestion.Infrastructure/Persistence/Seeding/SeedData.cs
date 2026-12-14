using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HospitalGestion.Infrastructure.Persistence.Seeding;

public static class SeedData
{
    private const string AdminEmail = "admin@hospital.local";
    private const string AdminDni = "00000000";
    private const string AdminPasswordHash =
        "PBKDF2$100000$hOTb+HVlCLWy16ka57rccw==$utuXDybpldHmgldFxqyczti29Stb1b4XnJlGbm9Wf8M=";
    private static readonly DateTime FechaCreacionSeed = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);

    public static void Aplicar(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Rol>().HasData(
            new Rol
            {
                Id = 1,
                Nombre = "Administrador",
                Descripcion = "Gestiona usuarios, roles, medicos, especialidades, consultorios y agendas."
            },
            new Rol
            {
                Id = 2,
                Nombre = "Medico",
                Descripcion = "Consulta su agenda y registra atenciones, historia clinica y recetas."
            },
            new Rol
            {
                Id = 3,
                Nombre = "Paciente",
                Descripcion = "Se registra, reserva y cancela turnos, y consulta su historial y recetas."
            });

        modelBuilder.Entity<Usuario>().HasData(new Usuario
        {
            Id = 1,
            Nombre = "Administrador",
            Apellido = "Sistema",
            Email = AdminEmail,
            Dni = AdminDni,
            PasswordHash = AdminPasswordHash,
            Estado = EstadoUsuario.Activo,
            FechaCreacion = FechaCreacionSeed,
            RolId = 1
        });

        modelBuilder.Entity<Administrador>().HasData(new Administrador
        {
            Id = 1,
            UsuarioId = 1,
            Cargo = "Administrador del sistema"
        });

        modelBuilder.Entity<Especialidad>().HasData(
            new Especialidad
            {
                Id = 1,
                Nombre = "Clínica Médica",
                Descripcion = "Atención clínica general de adultos.",
                DuracionTurnoMinutos = 30,
                Activa = true
            },
            new Especialidad
            {
                Id = 2,
                Nombre = "Cardiología",
                Descripcion = "Diagnóstico y seguimiento de enfermedades cardiovasculares.",
                DuracionTurnoMinutos = 45,
                Activa = true
            },
            new Especialidad
            {
                Id = 3,
                Nombre = "Pediatría",
                Descripcion = "Atención integral de niños y adolescentes.",
                DuracionTurnoMinutos = 30,
                Activa = true
            },
            new Especialidad
            {
                Id = 4,
                Nombre = "Dermatología",
                Descripcion = "Diagnóstico y tratamiento de enfermedades de la piel.",
                DuracionTurnoMinutos = 20,
                Activa = true
            });
    }
}

using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class TurnoConfiguration : IEntityTypeConfiguration<Turno>
{
    public void Configure(EntityTypeBuilder<Turno> builder)
    {
        builder.ToTable("Turnos", "dbo", tabla =>
        {
            tabla.HasCheckConstraint(
                "CK_Turnos_RangoHorario",
                "[FechaHoraInicio] < [FechaHoraFin]");
            tabla.HasCheckConstraint(
                "CK_Turnos_Estado",
                "[Estado] IN (1, 2, 3, 4, 5)");
        });

        builder.HasKey(turno => turno.Id);
        builder.Property(turno => turno.Id).ValueGeneratedOnAdd();

        builder.Property(turno => turno.FechaHoraInicio)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(turno => turno.FechaHoraFin)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(turno => turno.Estado)
            .HasConversion<int>()
            .IsRequired();

        builder.Property(turno => turno.MotivoConsulta).HasMaxLength(500);
        builder.Property(turno => turno.Observaciones).HasMaxLength(1000);
        builder.Property(turno => turno.MotivoCancelacion).HasMaxLength(500);

        builder.Property(turno => turno.FechaCreacion)
            .HasColumnType("datetime2")
            .HasDefaultValueSql("GETUTCDATE()")
            .IsRequired();

        builder.Property(turno => turno.FechaActualizacion)
            .HasColumnType("datetime2")
            .HasDefaultValueSql("GETUTCDATE()")
            .IsRequired();

        builder.Property<byte[]>("RowVersion")
            .IsRowVersion();

        builder.HasOne(turno => turno.Medico)
            .WithMany()
            .HasForeignKey(turno => turno.MedicoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(turno => turno.Paciente)
            .WithMany()
            .HasForeignKey(turno => turno.PacienteId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(turno => turno.Especialidad)
            .WithMany(especialidad => especialidad.Turnos)
            .HasForeignKey(turno => turno.EspecialidadId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(turno => new { turno.MedicoId, turno.FechaHoraInicio });
        builder.HasIndex(turno => new { turno.MedicoId, turno.FechaHoraFin });
        builder.HasIndex(turno => new { turno.PacienteId, turno.FechaHoraInicio });

        builder.HasIndex(turno => new { turno.MedicoId, turno.FechaHoraInicio })
            .IsUnique()
            .HasFilter("[Estado] <> 4")
            .HasDatabaseName("IX_Turnos_MedicoId_FechaHoraInicio_Activo");
    }
}

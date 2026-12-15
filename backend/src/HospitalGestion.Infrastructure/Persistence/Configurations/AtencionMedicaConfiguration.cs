using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class AtencionMedicaConfiguration : IEntityTypeConfiguration<AtencionMedica>
{
    public void Configure(EntityTypeBuilder<AtencionMedica> builder)
    {
        builder.ToTable("AtencionesMedicas", "dbo", tabla =>
        {
            tabla.HasCheckConstraint(
                "CK_AtencionesMedicas_Estado",
                "[Estado] IN (1, 2, 3)");
        });

        builder.HasKey(atencion => atencion.Id);
        builder.Property(atencion => atencion.Id).ValueGeneratedOnAdd();

        builder.Property(atencion => atencion.Diagnostico)
            .HasMaxLength(1000)
            .IsRequired();

        builder.Property(atencion => atencion.Tratamiento)
            .HasMaxLength(2000);

        builder.Property(atencion => atencion.ObservacionesCierre)
            .HasMaxLength(1000);

        builder.Property(atencion => atencion.Estado)
            .HasConversion<int>()
            .IsRequired();

        builder.Property(atencion => atencion.FechaCreacion)
            .HasColumnType("datetime2")
            .HasDefaultValueSql("GETUTCDATE()")
            .IsRequired();

        builder.Property(atencion => atencion.FechaCierre)
            .HasColumnType("datetime2");

        builder.Property<byte[]>("RowVersion")
            .IsRowVersion();

        builder.HasOne(atencion => atencion.Turno)
            .WithMany()
            .HasForeignKey(atencion => atencion.TurnoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(atencion => atencion.Medico)
            .WithMany()
            .HasForeignKey(atencion => atencion.MedicoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(atencion => atencion.Paciente)
            .WithMany()
            .HasForeignKey(atencion => atencion.PacienteId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(atencion => atencion.TurnoId)
            .IsUnique()
            .HasDatabaseName("IX_AtencionesMedicas_TurnoId_Unico");

        builder.HasIndex(atencion => new { atencion.PacienteId, atencion.FechaCreacion });
        builder.HasIndex(atencion => new { atencion.MedicoId, atencion.FechaCreacion });
    }
}

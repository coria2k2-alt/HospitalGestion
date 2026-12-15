using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class RecetaMedicaConfiguration : IEntityTypeConfiguration<RecetaMedica>
{
    public void Configure(EntityTypeBuilder<RecetaMedica> builder)
    {
        builder.ToTable("RecetasMedicas", "dbo");

        builder.HasKey(receta => receta.Id);
        builder.Property(receta => receta.Id).ValueGeneratedOnAdd();

        builder.Property(receta => receta.IndicacionesGenerales)
            .HasMaxLength(2000);

        builder.Property(receta => receta.FechaEmision)
            .HasColumnType("datetime2")
            .HasDefaultValueSql("GETUTCDATE()")
            .IsRequired();

        builder.HasOne(receta => receta.AtencionMedica)
            .WithMany()
            .HasForeignKey(receta => receta.AtencionMedicaId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(receta => receta.Medico)
            .WithMany()
            .HasForeignKey(receta => receta.MedicoId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(receta => receta.Paciente)
            .WithMany()
            .HasForeignKey(receta => receta.PacienteId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasMany(receta => receta.Items)
            .WithOne(item => item.RecetaMedica)
            .HasForeignKey(item => item.RecetaMedicaId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(receta => receta.AtencionMedicaId);
        builder.HasIndex(receta => new { receta.PacienteId, receta.FechaEmision });
        builder.HasIndex(receta => new { receta.MedicoId, receta.FechaEmision });
    }
}

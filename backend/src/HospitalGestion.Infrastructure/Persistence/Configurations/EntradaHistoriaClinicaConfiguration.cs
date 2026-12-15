using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class EntradaHistoriaClinicaConfiguration : IEntityTypeConfiguration<EntradaHistoriaClinica>
{
    public void Configure(EntityTypeBuilder<EntradaHistoriaClinica> builder)
    {
        builder.ToTable("EntradasHistoriaClinica", "dbo");

        builder.HasKey(entrada => entrada.Id);
        builder.Property(entrada => entrada.Id).ValueGeneratedOnAdd();

        builder.Property(entrada => entrada.Contenido)
            .HasMaxLength(4000)
            .IsRequired();

        builder.Property(entrada => entrada.FechaCreacion)
            .HasColumnType("datetime2")
            .HasDefaultValueSql("GETUTCDATE()")
            .IsRequired();

        builder.HasOne(entrada => entrada.AtencionMedica)
            .WithMany()
            .HasForeignKey(entrada => entrada.AtencionMedicaId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasOne(entrada => entrada.Paciente)
            .WithMany()
            .HasForeignKey(entrada => entrada.PacienteId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(entrada => new { entrada.PacienteId, entrada.FechaCreacion });
        builder.HasIndex(entrada => entrada.AtencionMedicaId);
    }
}

using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class EspecialidadConfiguration : IEntityTypeConfiguration<Especialidad>
{
    public void Configure(EntityTypeBuilder<Especialidad> builder)
    {
        builder.ToTable("Especialidades", "dbo", tabla =>
            tabla.HasCheckConstraint(
                "CK_Especialidades_DuracionTurnoMinutos",
                "[DuracionTurnoMinutos] BETWEEN 5 AND 240"));

        builder.HasKey(especialidad => especialidad.Id);
        builder.Property(especialidad => especialidad.Id).ValueGeneratedOnAdd();

        builder.Property(especialidad => especialidad.Nombre)
            .HasMaxLength(100)
            .IsRequired();
        builder.HasIndex(especialidad => especialidad.Nombre).IsUnique();

        builder.Property(especialidad => especialidad.Descripcion)
            .HasMaxLength(300)
            .IsRequired();

        builder.Property(especialidad => especialidad.DuracionTurnoMinutos).IsRequired();
        builder.Property(especialidad => especialidad.Activa).IsRequired();
    }
}

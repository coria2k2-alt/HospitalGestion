using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class ItemRecetaConfiguration : IEntityTypeConfiguration<ItemReceta>
{
    public void Configure(EntityTypeBuilder<ItemReceta> builder)
    {
        builder.ToTable("ItemsReceta", "dbo");

        builder.HasKey(item => item.Id);
        builder.Property(item => item.Id).ValueGeneratedOnAdd();

        builder.Property(item => item.Medicamento)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(item => item.Dosis)
            .HasMaxLength(100);

        builder.Property(item => item.Frecuencia)
            .HasMaxLength(100);

        builder.Property(item => item.Duracion)
            .HasMaxLength(100);

        builder.Property(item => item.Indicaciones)
            .HasMaxLength(500);

        builder.HasIndex(item => item.RecetaMedicaId);
    }
}

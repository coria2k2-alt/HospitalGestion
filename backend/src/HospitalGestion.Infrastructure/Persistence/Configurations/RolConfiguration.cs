using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class RolConfiguration : IEntityTypeConfiguration<Rol>
{
    public void Configure(EntityTypeBuilder<Rol> builder)
    {
        builder.ToTable("Roles", "dbo");

        builder.HasKey(rol => rol.Id);
        builder.Property(rol => rol.Id).ValueGeneratedOnAdd();

        builder.Property(rol => rol.Nombre)
            .HasMaxLength(50)
            .IsRequired();

        builder.Property(rol => rol.Descripcion)
            .HasMaxLength(200)
            .IsRequired();

        builder.HasIndex(rol => rol.Nombre).IsUnique();

        builder.HasMany(rol => rol.Usuarios)
            .WithOne(usuario => usuario.Rol)
            .HasForeignKey(usuario => usuario.RolId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}

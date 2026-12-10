using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class AdministradorConfiguration : IEntityTypeConfiguration<Administrador>
{
    public void Configure(EntityTypeBuilder<Administrador> builder)
    {
        builder.ToTable("Administradores", "dbo");

        builder.HasKey(administrador => administrador.Id);
        builder.Property(administrador => administrador.Id).ValueGeneratedOnAdd();

        builder.Property(administrador => administrador.Cargo)
            .HasMaxLength(100)
            .IsRequired();

        builder.HasOne(administrador => administrador.Usuario)
            .WithOne(usuario => usuario.Administrador)
            .HasForeignKey<Administrador>(administrador => administrador.UsuarioId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(administrador => administrador.UsuarioId).IsUnique();
    }
}

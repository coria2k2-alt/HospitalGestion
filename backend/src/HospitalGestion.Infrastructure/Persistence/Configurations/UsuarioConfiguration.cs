using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class UsuarioConfiguration : IEntityTypeConfiguration<Usuario>
{
    public void Configure(EntityTypeBuilder<Usuario> builder)
    {
        builder.ToTable("Usuarios", "dbo", tabla =>
            tabla.HasCheckConstraint("CK_Usuarios_Estado", "[Estado] IN (1, 2, 3)"));

        builder.HasKey(usuario => usuario.Id);
        builder.Property(usuario => usuario.Id).ValueGeneratedOnAdd();

        builder.Property(usuario => usuario.Nombre)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(usuario => usuario.Apellido)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(usuario => usuario.Email)
            .HasMaxLength(256)
            .IsRequired();
        builder.HasIndex(usuario => usuario.Email).IsUnique();

        builder.Property(usuario => usuario.Dni)
            .HasMaxLength(20)
            .IsRequired();
        builder.HasIndex(usuario => usuario.Dni).IsUnique();

        builder.Property(usuario => usuario.PasswordHash)
            .HasMaxLength(500)
            .IsRequired();

        builder.Property(usuario => usuario.Estado)
            .HasConversion<int>()
            .IsRequired();

        builder.Property(usuario => usuario.FechaCreacion)
            .HasColumnType("datetime2")
            .HasDefaultValueSql("GETUTCDATE()")
            .IsRequired();
    }
}

using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class PacienteConfiguration : IEntityTypeConfiguration<Paciente>
{
    public void Configure(EntityTypeBuilder<Paciente> builder)
    {
        builder.ToTable("Pacientes", "dbo");

        builder.HasKey(paciente => paciente.Id);
        builder.Property(paciente => paciente.Id).ValueGeneratedOnAdd();

        builder.Property(paciente => paciente.FechaNacimiento)
            .HasColumnType("datetime2")
            .IsRequired();

        builder.Property(paciente => paciente.Direccion).HasMaxLength(200);
        builder.Property(paciente => paciente.Telefono).HasMaxLength(30);
        builder.Property(paciente => paciente.ObraSocial).HasMaxLength(100);
        builder.Property(paciente => paciente.NumeroAfiliado).HasMaxLength(50);

        builder.HasOne(paciente => paciente.Usuario)
            .WithOne(usuario => usuario.Paciente)
            .HasForeignKey<Paciente>(paciente => paciente.UsuarioId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(paciente => paciente.UsuarioId).IsUnique();
    }
}

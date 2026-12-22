using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class MedicoConfiguration : IEntityTypeConfiguration<Medico>
{
    public void Configure(EntityTypeBuilder<Medico> builder)
    {
        builder.ToTable("Medicos", "dbo");

        builder.HasKey(medico => medico.Id);
        builder.Property(medico => medico.Id).ValueGeneratedOnAdd();

        builder.Property(medico => medico.Matricula)
            .HasMaxLength(50)
            .IsRequired();
        builder.HasIndex(medico => medico.Matricula).IsUnique();

        builder.Property(medico => medico.TelefonoContacto)
            .HasMaxLength(30)
            .IsRequired();

        builder.HasOne(medico => medico.Usuario)
            .WithOne(usuario => usuario.Medico)
            .HasForeignKey<Medico>(medico => medico.UsuarioId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(medico => medico.Especialidad)
            .WithMany(especialidad => especialidad.Medicos)
            .HasForeignKey(medico => medico.EspecialidadId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(medico => medico.UsuarioId).IsUnique();
        builder.HasIndex(medico => medico.EspecialidadId);
    }
}

using HospitalGestion.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HospitalGestion.Infrastructure.Persistence.Configurations;

public class DisponibilidadHorariaConfiguration : IEntityTypeConfiguration<DisponibilidadHoraria>
{
    public void Configure(EntityTypeBuilder<DisponibilidadHoraria> builder)
    {
        builder.ToTable("DisponibilidadesHorarias", "dbo", tabla =>
        {
            tabla.HasCheckConstraint(
                "CK_DisponibilidadesHorarias_Dia",
                "[Dia] IN (1, 2, 3, 4, 5, 6, 7)");
            tabla.HasCheckConstraint(
                "CK_DisponibilidadesHorarias_RangoHorario",
                "[HoraInicio] < [HoraFin]");
        });

        builder.HasKey(disponibilidad => disponibilidad.Id);
        builder.Property(disponibilidad => disponibilidad.Id).ValueGeneratedOnAdd();

        builder.Property(disponibilidad => disponibilidad.Dia)
            .HasConversion<int>()
            .IsRequired();

        builder.Property(disponibilidad => disponibilidad.HoraInicio)
            .HasColumnType("time")
            .IsRequired();

        builder.Property(disponibilidad => disponibilidad.HoraFin)
            .HasColumnType("time")
            .IsRequired();

        builder.Property(disponibilidad => disponibilidad.Activa).IsRequired();

        builder.HasOne(disponibilidad => disponibilidad.Medico)
            .WithMany()
            .HasForeignKey(disponibilidad => disponibilidad.MedicoId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(disponibilidad => disponibilidad.Especialidad)
            .WithMany(especialidad => especialidad.Disponibilidades)
            .HasForeignKey(disponibilidad => disponibilidad.EspecialidadId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(disponibilidad => new
        {
            disponibilidad.MedicoId,
            disponibilidad.Dia,
            disponibilidad.HoraInicio
        });
    }
}

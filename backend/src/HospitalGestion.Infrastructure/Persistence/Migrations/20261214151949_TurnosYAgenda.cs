using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace HospitalGestion.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class TurnosYAgenda : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "Especialidades",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Nombre = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Descripcion = table.Column<string>(type: "nvarchar(300)", maxLength: 300, nullable: false),
                    DuracionTurnoMinutos = table.Column<int>(type: "int", nullable: false),
                    Activa = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Especialidades", x => x.Id);
                    table.CheckConstraint("CK_Especialidades_DuracionTurnoMinutos", "[DuracionTurnoMinutos] BETWEEN 5 AND 240");
                });

            migrationBuilder.CreateTable(
                name: "DisponibilidadesHorarias",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MedicoId = table.Column<int>(type: "int", nullable: false),
                    EspecialidadId = table.Column<int>(type: "int", nullable: false),
                    Dia = table.Column<int>(type: "int", nullable: false),
                    HoraInicio = table.Column<TimeOnly>(type: "time", nullable: false),
                    HoraFin = table.Column<TimeOnly>(type: "time", nullable: false),
                    Activa = table.Column<bool>(type: "bit", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_DisponibilidadesHorarias", x => x.Id);
                    table.CheckConstraint("CK_DisponibilidadesHorarias_Dia", "[Dia] IN (1, 2, 3, 4, 5, 6, 7)");
                    table.CheckConstraint("CK_DisponibilidadesHorarias_RangoHorario", "[HoraInicio] < [HoraFin]");
                    table.ForeignKey(
                        name: "FK_DisponibilidadesHorarias_Especialidades_EspecialidadId",
                        column: x => x.EspecialidadId,
                        principalSchema: "dbo",
                        principalTable: "Especialidades",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_DisponibilidadesHorarias_Medicos_MedicoId",
                        column: x => x.MedicoId,
                        principalSchema: "dbo",
                        principalTable: "Medicos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "Turnos",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MedicoId = table.Column<int>(type: "int", nullable: false),
                    PacienteId = table.Column<int>(type: "int", nullable: false),
                    EspecialidadId = table.Column<int>(type: "int", nullable: false),
                    FechaHoraInicio = table.Column<DateTime>(type: "datetime2", nullable: false),
                    FechaHoraFin = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Estado = table.Column<int>(type: "int", nullable: false),
                    MotivoConsulta = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    Observaciones = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    MotivoCancelacion = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    FechaActualizacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Turnos", x => x.Id);
                    table.CheckConstraint("CK_Turnos_Estado", "[Estado] IN (1, 2, 3, 4, 5)");
                    table.CheckConstraint("CK_Turnos_RangoHorario", "[FechaHoraInicio] < [FechaHoraFin]");
                    table.ForeignKey(
                        name: "FK_Turnos_Especialidades_EspecialidadId",
                        column: x => x.EspecialidadId,
                        principalSchema: "dbo",
                        principalTable: "Especialidades",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Turnos_Medicos_MedicoId",
                        column: x => x.MedicoId,
                        principalSchema: "dbo",
                        principalTable: "Medicos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Turnos_Pacientes_PacienteId",
                        column: x => x.PacienteId,
                        principalSchema: "dbo",
                        principalTable: "Pacientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.InsertData(
                schema: "dbo",
                table: "Especialidades",
                columns: new[] { "Id", "Activa", "Descripcion", "DuracionTurnoMinutos", "Nombre" },
                values: new object[,]
                {
                    { 1, true, "Atención clínica general de adultos.", 30, "Clínica Médica" },
                    { 2, true, "Diagnóstico y seguimiento de enfermedades cardiovasculares.", 45, "Cardiología" },
                    { 3, true, "Atención integral de niños y adolescentes.", 30, "Pediatría" },
                    { 4, true, "Diagnóstico y tratamiento de enfermedades de la piel.", 20, "Dermatología" }
                });

            migrationBuilder.CreateIndex(
                name: "IX_DisponibilidadesHorarias_EspecialidadId",
                schema: "dbo",
                table: "DisponibilidadesHorarias",
                column: "EspecialidadId");

            migrationBuilder.CreateIndex(
                name: "IX_DisponibilidadesHorarias_MedicoId_Dia_HoraInicio",
                schema: "dbo",
                table: "DisponibilidadesHorarias",
                columns: new[] { "MedicoId", "Dia", "HoraInicio" });

            migrationBuilder.CreateIndex(
                name: "IX_Especialidades_Nombre",
                schema: "dbo",
                table: "Especialidades",
                column: "Nombre",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Turnos_EspecialidadId",
                schema: "dbo",
                table: "Turnos",
                column: "EspecialidadId");

            migrationBuilder.CreateIndex(
                name: "IX_Turnos_MedicoId_FechaHoraFin",
                schema: "dbo",
                table: "Turnos",
                columns: new[] { "MedicoId", "FechaHoraFin" });

            migrationBuilder.CreateIndex(
                name: "IX_Turnos_MedicoId_FechaHoraInicio_Activo",
                schema: "dbo",
                table: "Turnos",
                columns: new[] { "MedicoId", "FechaHoraInicio" },
                unique: true,
                filter: "[Estado] <> 4");

            migrationBuilder.CreateIndex(
                name: "IX_Turnos_PacienteId_FechaHoraInicio",
                schema: "dbo",
                table: "Turnos",
                columns: new[] { "PacienteId", "FechaHoraInicio" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "DisponibilidadesHorarias",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Turnos",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Especialidades",
                schema: "dbo");
        }
    }
}

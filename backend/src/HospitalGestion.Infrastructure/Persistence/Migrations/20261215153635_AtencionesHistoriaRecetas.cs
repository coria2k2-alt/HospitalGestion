using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HospitalGestion.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AtencionesHistoriaRecetas : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AtencionesMedicas",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TurnoId = table.Column<int>(type: "int", nullable: false),
                    MedicoId = table.Column<int>(type: "int", nullable: false),
                    PacienteId = table.Column<int>(type: "int", nullable: false),
                    Diagnostico = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: false),
                    Tratamiento = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Estado = table.Column<int>(type: "int", nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    FechaCierre = table.Column<DateTime>(type: "datetime2", nullable: true),
                    ObservacionesCierre = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AtencionesMedicas", x => x.Id);
                    table.CheckConstraint("CK_AtencionesMedicas_Estado", "[Estado] IN (1, 2, 3)");
                    table.ForeignKey(
                        name: "FK_AtencionesMedicas_Medicos_MedicoId",
                        column: x => x.MedicoId,
                        principalSchema: "dbo",
                        principalTable: "Medicos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AtencionesMedicas_Pacientes_PacienteId",
                        column: x => x.PacienteId,
                        principalSchema: "dbo",
                        principalTable: "Pacientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AtencionesMedicas_Turnos_TurnoId",
                        column: x => x.TurnoId,
                        principalSchema: "dbo",
                        principalTable: "Turnos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "EntradasHistoriaClinica",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AtencionMedicaId = table.Column<int>(type: "int", nullable: false),
                    PacienteId = table.Column<int>(type: "int", nullable: false),
                    Contenido = table.Column<string>(type: "nvarchar(4000)", maxLength: 4000, nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    UsuarioId = table.Column<int>(type: "int", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_EntradasHistoriaClinica", x => x.Id);
                    table.ForeignKey(
                        name: "FK_EntradasHistoriaClinica_AtencionesMedicas_AtencionMedicaId",
                        column: x => x.AtencionMedicaId,
                        principalSchema: "dbo",
                        principalTable: "AtencionesMedicas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_EntradasHistoriaClinica_Pacientes_PacienteId",
                        column: x => x.PacienteId,
                        principalSchema: "dbo",
                        principalTable: "Pacientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RecetasMedicas",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    AtencionMedicaId = table.Column<int>(type: "int", nullable: false),
                    MedicoId = table.Column<int>(type: "int", nullable: false),
                    PacienteId = table.Column<int>(type: "int", nullable: false),
                    FechaEmision = table.Column<DateTime>(type: "datetime2", nullable: false, defaultValueSql: "GETUTCDATE()"),
                    IndicacionesGenerales = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RecetasMedicas", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RecetasMedicas_AtencionesMedicas_AtencionMedicaId",
                        column: x => x.AtencionMedicaId,
                        principalSchema: "dbo",
                        principalTable: "AtencionesMedicas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RecetasMedicas_Medicos_MedicoId",
                        column: x => x.MedicoId,
                        principalSchema: "dbo",
                        principalTable: "Medicos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RecetasMedicas_Pacientes_PacienteId",
                        column: x => x.PacienteId,
                        principalSchema: "dbo",
                        principalTable: "Pacientes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ItemsReceta",
                schema: "dbo",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RecetaMedicaId = table.Column<int>(type: "int", nullable: false),
                    Medicamento = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Dosis = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Frecuencia = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Duracion = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: true),
                    Indicaciones = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ItemsReceta", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ItemsReceta_RecetasMedicas_RecetaMedicaId",
                        column: x => x.RecetaMedicaId,
                        principalSchema: "dbo",
                        principalTable: "RecetasMedicas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AtencionesMedicas_MedicoId_FechaCreacion",
                schema: "dbo",
                table: "AtencionesMedicas",
                columns: new[] { "MedicoId", "FechaCreacion" });

            migrationBuilder.CreateIndex(
                name: "IX_AtencionesMedicas_PacienteId_FechaCreacion",
                schema: "dbo",
                table: "AtencionesMedicas",
                columns: new[] { "PacienteId", "FechaCreacion" });

            migrationBuilder.CreateIndex(
                name: "IX_AtencionesMedicas_TurnoId_Unico",
                schema: "dbo",
                table: "AtencionesMedicas",
                column: "TurnoId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_EntradasHistoriaClinica_AtencionMedicaId",
                schema: "dbo",
                table: "EntradasHistoriaClinica",
                column: "AtencionMedicaId");

            migrationBuilder.CreateIndex(
                name: "IX_EntradasHistoriaClinica_PacienteId_FechaCreacion",
                schema: "dbo",
                table: "EntradasHistoriaClinica",
                columns: new[] { "PacienteId", "FechaCreacion" });

            migrationBuilder.CreateIndex(
                name: "IX_ItemsReceta_RecetaMedicaId",
                schema: "dbo",
                table: "ItemsReceta",
                column: "RecetaMedicaId");

            migrationBuilder.CreateIndex(
                name: "IX_RecetasMedicas_AtencionMedicaId",
                schema: "dbo",
                table: "RecetasMedicas",
                column: "AtencionMedicaId");

            migrationBuilder.CreateIndex(
                name: "IX_RecetasMedicas_MedicoId_FechaEmision",
                schema: "dbo",
                table: "RecetasMedicas",
                columns: new[] { "MedicoId", "FechaEmision" });

            migrationBuilder.CreateIndex(
                name: "IX_RecetasMedicas_PacienteId_FechaEmision",
                schema: "dbo",
                table: "RecetasMedicas",
                columns: new[] { "PacienteId", "FechaEmision" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "EntradasHistoriaClinica",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "ItemsReceta",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "RecetasMedicas",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "AtencionesMedicas",
                schema: "dbo");
        }
    }
}

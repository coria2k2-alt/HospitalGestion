using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HospitalGestion.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AsignarEspecialidadMedico : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "EspecialidadId",
                schema: "dbo",
                table: "Medicos",
                type: "int",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Medicos_EspecialidadId",
                schema: "dbo",
                table: "Medicos",
                column: "EspecialidadId");

            migrationBuilder.AddForeignKey(
                name: "FK_Medicos_Especialidades_EspecialidadId",
                schema: "dbo",
                table: "Medicos",
                column: "EspecialidadId",
                principalSchema: "dbo",
                principalTable: "Especialidades",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Medicos_Especialidades_EspecialidadId",
                schema: "dbo",
                table: "Medicos");

            migrationBuilder.DropIndex(
                name: "IX_Medicos_EspecialidadId",
                schema: "dbo",
                table: "Medicos");

            migrationBuilder.DropColumn(
                name: "EspecialidadId",
                schema: "dbo",
                table: "Medicos");
        }
    }
}

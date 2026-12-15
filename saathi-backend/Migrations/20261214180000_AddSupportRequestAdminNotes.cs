using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace saathi_backend.Migrations
{
    /// <inheritdoc />
    public partial class AddSupportRequestAdminNotes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "AdminNotes",
                table: "SupportRequests",
                type: "TEXT",
                nullable: false,
                defaultValue: "");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "AdminNotes",
                table: "SupportRequests");
        }
    }
}

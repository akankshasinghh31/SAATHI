using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace saathi_backend.Migrations
{
    /// <inheritdoc />
    public partial class AddLocationSharingToFamilyMember : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "LastSharedLocation",
                table: "FamilyMembers",
                type: "TEXT",
                nullable: false,
                defaultValue: "");

            migrationBuilder.AddColumn<bool>(
                name: "ShareLocationEnabled",
                table: "FamilyMembers",
                type: "INTEGER",
                nullable: false,
                defaultValue: false);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastSharedLocation",
                table: "FamilyMembers");

            migrationBuilder.DropColumn(
                name: "ShareLocationEnabled",
                table: "FamilyMembers");
        }
    }
}

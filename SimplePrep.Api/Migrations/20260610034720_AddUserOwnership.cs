using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SimplePrep.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddUserOwnership : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Pre-auth test data has no owner; wipe it rather than backfill.
            // Deleting weekly_plans first cascades meals, lists, quick-adds,
            // aggregated items, orders (and their items), and snapshots, which
            // also clears the FK references into recipes and shopping_lists.
            // Stores are shared seed data and are kept.
            migrationBuilder.Sql("DELETE FROM weekly_plans;");
            migrationBuilder.Sql("DELETE FROM recipes;");
            migrationBuilder.Sql("DELETE FROM shopping_lists;");

            migrationBuilder.DropIndex(
                name: "IX_weekly_plans_WeekStartDate",
                table: "weekly_plans");

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "weekly_plans",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "weekly_history_snapshots",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "shopping_lists",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "recipes",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "orders",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.AddColumn<Guid>(
                name: "UserId",
                table: "aggregated_items",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"));

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plans_UserId_WeekStartDate",
                table: "weekly_plans",
                columns: new[] { "UserId", "WeekStartDate" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_weekly_history_snapshots_UserId",
                table: "weekly_history_snapshots",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_shopping_lists_UserId",
                table: "shopping_lists",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_recipes_UserId",
                table: "recipes",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_orders_UserId",
                table: "orders",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_aggregated_items_UserId",
                table: "aggregated_items",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_weekly_plans_UserId_WeekStartDate",
                table: "weekly_plans");

            migrationBuilder.DropIndex(
                name: "IX_weekly_history_snapshots_UserId",
                table: "weekly_history_snapshots");

            migrationBuilder.DropIndex(
                name: "IX_shopping_lists_UserId",
                table: "shopping_lists");

            migrationBuilder.DropIndex(
                name: "IX_recipes_UserId",
                table: "recipes");

            migrationBuilder.DropIndex(
                name: "IX_orders_UserId",
                table: "orders");

            migrationBuilder.DropIndex(
                name: "IX_aggregated_items_UserId",
                table: "aggregated_items");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "weekly_plans");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "weekly_history_snapshots");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "shopping_lists");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "recipes");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "orders");

            migrationBuilder.DropColumn(
                name: "UserId",
                table: "aggregated_items");

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plans_WeekStartDate",
                table: "weekly_plans",
                column: "WeekStartDate",
                unique: true);
        }
    }
}

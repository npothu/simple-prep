using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SimplePrep.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddAggregatedItems : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "aggregated_items",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    WeeklyPlanId = table.Column<Guid>(type: "uuid", nullable: false),
                    StoreId = table.Column<Guid>(type: "uuid", nullable: true),
                    SuggestedStoreId = table.Column<Guid>(type: "uuid", nullable: true),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    NormalizedName = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Quantity = table.Column<decimal>(type: "numeric(9,3)", precision: 9, scale: 3, nullable: false),
                    Unit = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    UnitGroup = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    ProductLine = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    ProductNameOverride = table.Column<string>(type: "character varying(300)", maxLength: 300, nullable: true),
                    IsChecked = table.Column<bool>(type: "boolean", nullable: false),
                    SourceTags = table.Column<string[]>(type: "text[]", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_aggregated_items", x => x.Id);
                    table.ForeignKey(
                        name: "FK_aggregated_items_stores_StoreId",
                        column: x => x.StoreId,
                        principalTable: "stores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_aggregated_items_stores_SuggestedStoreId",
                        column: x => x.SuggestedStoreId,
                        principalTable: "stores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_aggregated_items_weekly_plans_WeeklyPlanId",
                        column: x => x.WeeklyPlanId,
                        principalTable: "weekly_plans",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_aggregated_items_StoreId",
                table: "aggregated_items",
                column: "StoreId");

            migrationBuilder.CreateIndex(
                name: "IX_aggregated_items_SuggestedStoreId",
                table: "aggregated_items",
                column: "SuggestedStoreId");

            migrationBuilder.CreateIndex(
                name: "IX_aggregated_items_WeeklyPlanId",
                table: "aggregated_items",
                column: "WeeklyPlanId");

            migrationBuilder.CreateIndex(
                name: "IX_aggregated_items_WeeklyPlanId_NormalizedName_UnitGroup",
                table: "aggregated_items",
                columns: new[] { "WeeklyPlanId", "NormalizedName", "UnitGroup" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "aggregated_items");
        }
    }
}

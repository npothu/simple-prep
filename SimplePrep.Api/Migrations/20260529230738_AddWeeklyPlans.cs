using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace SimplePrep.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddWeeklyPlans : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "weekly_plans",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    WeekStartDate = table.Column<DateOnly>(type: "date", nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_weekly_plans", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "weekly_plan_lists",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    WeeklyPlanId = table.Column<Guid>(type: "uuid", nullable: false),
                    ShoppingListId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_weekly_plan_lists", x => x.Id);
                    table.ForeignKey(
                        name: "FK_weekly_plan_lists_shopping_lists_ShoppingListId",
                        column: x => x.ShoppingListId,
                        principalTable: "shopping_lists",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_weekly_plan_lists_weekly_plans_WeeklyPlanId",
                        column: x => x.WeeklyPlanId,
                        principalTable: "weekly_plans",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "weekly_plan_meals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    WeeklyPlanId = table.Column<Guid>(type: "uuid", nullable: false),
                    RecipeId = table.Column<Guid>(type: "uuid", nullable: false),
                    ServingMultiplier = table.Column<decimal>(type: "numeric(6,2)", precision: 6, scale: 2, nullable: false),
                    DefaultStoreId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_weekly_plan_meals", x => x.Id);
                    table.ForeignKey(
                        name: "FK_weekly_plan_meals_recipes_RecipeId",
                        column: x => x.RecipeId,
                        principalTable: "recipes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_weekly_plan_meals_stores_DefaultStoreId",
                        column: x => x.DefaultStoreId,
                        principalTable: "stores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_weekly_plan_meals_weekly_plans_WeeklyPlanId",
                        column: x => x.WeeklyPlanId,
                        principalTable: "weekly_plans",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "weekly_plan_quick_adds",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    WeeklyPlanId = table.Column<Guid>(type: "uuid", nullable: false),
                    Name = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: false),
                    Quantity = table.Column<decimal>(type: "numeric(9,3)", precision: 9, scale: 3, nullable: false),
                    Unit = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    ProductLine = table.Column<string>(type: "character varying(200)", maxLength: 200, nullable: true),
                    StoreId = table.Column<Guid>(type: "uuid", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_weekly_plan_quick_adds", x => x.Id);
                    table.ForeignKey(
                        name: "FK_weekly_plan_quick_adds_stores_StoreId",
                        column: x => x.StoreId,
                        principalTable: "stores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_weekly_plan_quick_adds_weekly_plans_WeeklyPlanId",
                        column: x => x.WeeklyPlanId,
                        principalTable: "weekly_plans",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_lists_ShoppingListId",
                table: "weekly_plan_lists",
                column: "ShoppingListId");

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_lists_WeeklyPlanId_ShoppingListId",
                table: "weekly_plan_lists",
                columns: new[] { "WeeklyPlanId", "ShoppingListId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_meals_DefaultStoreId",
                table: "weekly_plan_meals",
                column: "DefaultStoreId");

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_meals_RecipeId",
                table: "weekly_plan_meals",
                column: "RecipeId");

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_meals_WeeklyPlanId_RecipeId",
                table: "weekly_plan_meals",
                columns: new[] { "WeeklyPlanId", "RecipeId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_quick_adds_StoreId",
                table: "weekly_plan_quick_adds",
                column: "StoreId");

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plan_quick_adds_WeeklyPlanId",
                table: "weekly_plan_quick_adds",
                column: "WeeklyPlanId");

            migrationBuilder.CreateIndex(
                name: "IX_weekly_plans_WeekStartDate",
                table: "weekly_plans",
                column: "WeekStartDate",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "weekly_plan_lists");

            migrationBuilder.DropTable(
                name: "weekly_plan_meals");

            migrationBuilder.DropTable(
                name: "weekly_plan_quick_adds");

            migrationBuilder.DropTable(
                name: "weekly_plans");
        }
    }
}

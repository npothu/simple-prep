using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record AddWeeklyPlanMealRequest(
    [Required] Guid RecipeId,
    [Range(0.01, 100)] decimal ServingMultiplier,
    [Required] Guid DefaultStoreId);

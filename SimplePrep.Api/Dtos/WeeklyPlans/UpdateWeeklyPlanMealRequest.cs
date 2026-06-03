using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record UpdateWeeklyPlanMealRequest(
    [Range(0.01, 100)] decimal ServingMultiplier,
    [Required] Guid DefaultStoreId);

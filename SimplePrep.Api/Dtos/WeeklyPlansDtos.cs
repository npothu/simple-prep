using System.ComponentModel.DataAnnotations;

namespace SimplePrep.Api.Dtos;

public record WeeklyPlanResponse(
    Guid Id,
    DateOnly WeekStartDate,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<WeeklyPlanMealResponse> Meals,
    List<WeeklyPlanListResponse> Lists,
    List<WeeklyPlanQuickAddResponse> QuickAdds);

public record WeeklyPlanMealResponse(
    Guid Id,
    Guid RecipeId,
    string RecipeTitle,
    decimal ServingMultiplier,
    Guid DefaultStoreId,
    string DefaultStoreName);

public record WeeklyPlanListResponse(
    Guid Id,
    Guid ShoppingListId,
    string ShoppingListName);

public record WeeklyPlanQuickAddResponse(
    Guid Id,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    Guid StoreId,
    string StoreName);

public record AddWeeklyPlanMealRequest(
    [Required] Guid RecipeId,
    [Range(0.01, 100)] decimal ServingMultiplier,
    [Required] Guid DefaultStoreId);

public record UpdateWeeklyPlanMealRequest(
    [Range(0.01, 100)] decimal ServingMultiplier,
    [Required] Guid DefaultStoreId);

public record CreateWeeklyPlanQuickAddRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.001, 10000)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Required] Guid StoreId);

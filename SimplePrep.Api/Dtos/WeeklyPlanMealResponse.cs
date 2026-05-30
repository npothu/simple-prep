namespace SimplePrep.Api.Dtos;

public record WeeklyPlanMealResponse(
    Guid Id,
    Guid RecipeId,
    string RecipeTitle,
    decimal ServingMultiplier,
    Guid DefaultStoreId,
    string DefaultStoreName);

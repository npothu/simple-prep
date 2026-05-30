namespace SimplePrep.Api.Dtos;

public record WeeklyPlanListResponse(
    Guid Id,
    Guid ShoppingListId,
    string ShoppingListName);

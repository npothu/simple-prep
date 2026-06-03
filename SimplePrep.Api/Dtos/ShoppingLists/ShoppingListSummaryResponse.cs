namespace SimplePrep.Api.Dtos;

public record ShoppingListSummaryResponse(
    Guid Id,
    string Name,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int ItemCount);

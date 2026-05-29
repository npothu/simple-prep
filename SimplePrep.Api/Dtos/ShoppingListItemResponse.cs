namespace SimplePrep.Api.Dtos;

public record ShoppingListItemResponse(Guid Id, string Name, decimal Quantity, string Unit, string? ProductLine, int SortOrder);

namespace SimplePrep.Api.Dtos;

public record RecipeIngredientResponse(Guid Id, string Name, decimal Quantity, string Unit, string? ProductLine, int SortOrder);

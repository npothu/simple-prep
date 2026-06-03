namespace SimplePrep.Api.Dtos;

public record RecipeSummaryResponse(Guid Id, string Title, int Servings, DateTime CreatedAt,
    DateTime UpdatedAt, string[] Tags);

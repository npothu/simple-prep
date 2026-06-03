namespace SimplePrep.Api.Dtos;

public record RecipeResponse(Guid Id, string Title, int Servings, DateTime CreatedAt,
    DateTime UpdatedAt, List<RecipeIngredientResponse> Ingredients, List<RecipeStepResponse> Steps, string[] Tags);

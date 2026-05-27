namespace SimplePrep.Api.Dtos;

public record RecipeStepResponse(int SortOrder, string Content, Guid RecipeId);
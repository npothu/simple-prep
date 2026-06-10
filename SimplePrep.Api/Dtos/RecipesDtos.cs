using System.ComponentModel.DataAnnotations;

namespace SimplePrep.Api.Dtos;

public record CreateRecipeRequest(
    [Required, StringLength(200)] string Title,
    [Range(1, 100)] int Servings,
    [Required] List<CreateRecipeIngredientRequest> Ingredients,
    [Required] List<CreateRecipeStepRequest> Steps,
    [Required] string[] Tags);

public record CreateRecipeIngredientRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.000, 10000.000)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Range(0, 100)] int SortOrder);

public record CreateRecipeStepRequest(
    [Range(0, 10000)] int SortOrder,
    [Required] string Content);

public record UpdateRecipeRequest(
    [Required, StringLength(200)] string Title,
    [Range(1, 100)] int Servings,
    [Required] List<UpdateRecipeIngredientRequest> Ingredients,
    [Required] List<UpdateRecipeStepRequest> Steps,
    [Required] string[] Tags);

public record UpdateRecipeIngredientRequest(
    Guid? Id,
    [Required, StringLength(200)] string Name,
    [Range(0.000, 10000.000)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Range(0, 100)] int SortOrder);

public record UpdateRecipeStepRequest(
    Guid? Id,
    [Range(0, 10000)] int SortOrder,
    [Required] string Content);

public record RecipeSummaryResponse(
    Guid Id,
    string Title,
    int Servings,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    string[] Tags);

public record RecipeResponse(
    Guid Id,
    string Title,
    int Servings,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<RecipeIngredientResponse> Ingredients,
    List<RecipeStepResponse> Steps,
    string[] Tags);

public record RecipeIngredientResponse(
    Guid Id,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    int SortOrder);

public record RecipeStepResponse(
    Guid Id,
    int SortOrder,
    string Content);

using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateRecipeRequest(
    [property: Required, StringLength(200)] string Title,
    [property: Range(1, 100)] int Servings,
    [property: Required] List<CreateRecipeIngredientRequest> Ingredients,
    [property: Required] List<CreateRecipeStepRequest> Steps,
    [property: Required] string[] Tags);
using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateRecipeRequest(
    [Required, StringLength(200)] string Title,
    [Range(1, 100)] int Servings,
    [Required] List<CreateRecipeIngredientRequest> Ingredients,
    [Required] List<CreateRecipeStepRequest> Steps,
    [Required] string[] Tags);
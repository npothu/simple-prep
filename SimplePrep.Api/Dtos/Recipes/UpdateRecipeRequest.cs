using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record UpdateRecipeRequest(
	[Required, StringLength(200)] string Title,
	[Range(1, 100)] int Servings,
	[Required] List<UpdateRecipeIngredientRequest> Ingredients,
	[Required] List<UpdateRecipeStepRequest> Steps,
	[Required] string[] Tags);
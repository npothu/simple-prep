using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateRecipeStepRequest(
	[property: Range(0, 10000)] int SortOrder,
	[property: Required] string Content);
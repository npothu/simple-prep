using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateRecipeStepRequest(
	[Range(0, 10000)] int SortOrder,
	[Required] string Content);
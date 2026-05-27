using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateRecipeIngredientRequest(
    [property: Required, StringLength(200)] string Name,
    [property: Range(0.000, 10000.000)] decimal Quantity,
    [property: Required, StringLength(50)] string Unit,
    [property: StringLength(200)] string? ProductLine,
    [property: Range(0, 100)] int SortOrder);

using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record UpdateShoppingListItemRequest(
    Guid? Id,
    [Required, StringLength(200)] string Name,
    [Range(0.000, 10000.000)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Range(0, 100)] int SortOrder);

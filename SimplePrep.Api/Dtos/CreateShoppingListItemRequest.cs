using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateShoppingListItemRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.000, 100000.00)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Range(0, 100)] int SortOrder);
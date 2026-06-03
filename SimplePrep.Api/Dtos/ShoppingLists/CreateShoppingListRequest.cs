using System.ComponentModel;
using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateShoppingListRequest(
    [Required, StringLength(200)] string Name,
    [Required] List<CreateShoppingListItemRequest> Items
);
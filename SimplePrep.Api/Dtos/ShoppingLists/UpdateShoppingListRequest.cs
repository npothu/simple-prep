using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record UpdateShoppingListRequest(
	[Required, StringLength(200)] string Name,
	[Required] List<UpdateShoppingListItemRequest> Items);
using SimplePrep.Api.Domain;

namespace SimplePrep.Api.Dtos;

public record ShoppingListResponse(Guid Id, string Name, DateTime CreatedAt, DateTime UpdatedAt,
   List<ShoppingListItemResponse> Items);

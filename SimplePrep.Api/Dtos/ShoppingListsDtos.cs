using System.ComponentModel.DataAnnotations;

namespace SimplePrep.Api.Dtos;

public record CreateShoppingListRequest(
    [Required, StringLength(200)] string Name,
    [Required] List<CreateShoppingListItemRequest> Items);

public record CreateShoppingListItemRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.000, 100000.00)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Range(0, 100)] int SortOrder);

public record UpdateShoppingListRequest(
    [Required, StringLength(200)] string Name,
    [Required] List<UpdateShoppingListItemRequest> Items);

public record UpdateShoppingListItemRequest(
    Guid? Id,
    [Required, StringLength(200)] string Name,
    [Range(0.000, 10000.000)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Range(0, 100)] int SortOrder);

public record ShoppingListSummaryResponse(
    Guid Id,
    string Name,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int ItemCount);

public record ShoppingListResponse(
    Guid Id,
    string Name,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<ShoppingListItemResponse> Items);

public record ShoppingListItemResponse(
    Guid Id,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    int SortOrder);

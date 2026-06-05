using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CartHandoffRequest(
    Guid OrderId,
    [Required, StringLength(50)] string Platform,
    [Required, StringLength(200)] string StoreName,
    StoreConfigRequest? StoreConfig,
    [Required, StringLength(200)] string Title,
    Uri LinkbackUrl,
    [Required] List<CartItemRequest> Items
);

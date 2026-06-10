using System.ComponentModel.DataAnnotations;

namespace SimplePrep.Api.Dtos;

public record CreateOrderRequest(Guid? StoreId);

public record UpdateOrderStatusRequest([Required] string Status);

public record UpdateOrderCostRequest(decimal? TotalCost);

public record OrderSummaryResponse(
    Guid Id,
    Guid WeeklyPlanId,
    DateOnly WeekStartDate,
    Guid? StoreId,
    string StoreName,
    string Status,
    decimal? TotalCost,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int ItemCount);

public record OrderResponse(
    Guid Id,
    Guid WeeklyPlanId,
    Guid? StoreId,
    string StoreName,
    string Status,
    decimal? TotalCost,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<OrderItemResponse> Items);

public record OrderItemResponse(
    Guid Id,
    Guid SourceAggregatedItemId,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string? ProductNameOverride,
    List<string> SourceTags,
    int SortOrder);

public record OrderJsonExportResponse(
    Guid OrderId,
    Guid WeeklyPlanId,
    Guid? StoreId,
    string StoreName,
    string Status,
    DateTime CreatedAt,
    List<OrderJsonExportItemResponse> Items);

public record OrderJsonExportItemResponse(
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string? ProductNameOverride);

public record CartHandoffRequest(
    Guid OrderId,
    [Required, StringLength(50)] string Platform,
    [Required, StringLength(200)] string StoreName,
    StoreConfigRequest? StoreConfig,
    [Required, StringLength(200)] string Title,
    Uri LinkbackUrl,
    [Required] List<CartItemRequest> Items);

public record StoreConfigRequest(string Brand, string AlmBrandId);

public record CartItemRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.000, 100000.00)] decimal Quantity,
    [Required, StringLength(50)] string Unit);

public record CartHandoffResponse(
    string Platform,
    string HandoffType,
    Uri? Url,
    string? Method,
    Uri? ActionUrl,
    Dictionary<string, string>? Fields);

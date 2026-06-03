namespace SimplePrep.Api.Dtos;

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
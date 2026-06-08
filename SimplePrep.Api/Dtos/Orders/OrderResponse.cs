namespace SimplePrep.Api.Dtos;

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

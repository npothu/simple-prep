namespace SimplePrep.Api.Dtos;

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

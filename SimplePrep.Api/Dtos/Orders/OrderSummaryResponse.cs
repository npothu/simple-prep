namespace SimplePrep.Api.Dtos;

public record OrderSummaryResponse(
    Guid Id,
    Guid WeeklyPlanId,
    DateOnly WeekStartDate,
    Guid? StoreId,
    string StoreName,
    string Status,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    int ItemCount);

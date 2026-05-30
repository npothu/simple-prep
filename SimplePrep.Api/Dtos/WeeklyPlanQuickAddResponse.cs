namespace SimplePrep.Api.Dtos;

public record WeeklyPlanQuickAddResponse(
    Guid Id,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    Guid StoreId,
    string StoreName);

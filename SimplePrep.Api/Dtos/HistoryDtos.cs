using SimplePrep.Api.Domain;

namespace SimplePrep.Api.Dtos;

public record WeeklyHistorySnapshotResponse(
    Guid Id,
    Guid WeeklyPlanId,
    DateOnly WeekStartDate,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    WeeklyHistorySnapshotData Data);

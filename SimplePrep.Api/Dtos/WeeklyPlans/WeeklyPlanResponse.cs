namespace SimplePrep.Api.Dtos;

public record WeeklyPlanResponse(
    Guid Id,
    DateOnly WeekStartDate,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<WeeklyPlanMealResponse> Meals,
    List<WeeklyPlanListResponse> Lists,
    List<WeeklyPlanQuickAddResponse> QuickAdds);

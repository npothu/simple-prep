namespace SimplePrep.Api.Domain;

public class WeeklyPlan : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<WeeklyPlanMeal> Meals { get; set; } = new List<WeeklyPlanMeal>();
    public List<WeeklyPlanList> Lists { get; set; } = new List<WeeklyPlanList>();
    public List<WeeklyPlanQuickAdd> QuickAdds { get; set; } = new List<WeeklyPlanQuickAdd>();
    public List<AggregatedItem> AggregatedItems { get; set; } = new List<AggregatedItem>();
    public List<Order> Orders { get; set; } = new List<Order>();
}
